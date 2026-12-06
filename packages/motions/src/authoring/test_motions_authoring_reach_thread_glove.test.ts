import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineComposition,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEnginePlanarGeometry,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMoviePlanarPoint,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSoftAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

const rotation = { x: 0, y: 0, z: 0, w: 1 };
const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const ready: number = 0.37 + 0.62;
const opening: number = ready + 0.23;
const clear: number = opening + 0.28;
const end: number = clear + 0.12;
const chamber: number = 0.26;
const vector: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;

/**
 * The posed free hand crosses an independently held and flexing glove cuff.
 *
 * Scenarios:
 * 1. The displayed palm takes the cuff centre at its off-grid film cue and
 *    the digits' posed solids enter the common chamber.
 * 2. The holder keeps its cloth pin and the wearer's two feet stay planted.
 * 3. An otherwise equivalent cuff with too little room refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the cuff cue, material and capture of the hand.
 * @evidence contracts/development/testing.md#behavioral-verification Composes Reach and a separate material solve through Performance, then reads displayed palm, finger solids and cloth.
 * @evidence contracts/development/testing.md#independent-expectations Uses the fixture's known plane and material walls plus posed segment distances without calling Reach's measurements.
 */
export async function test_motions_authoring_reach_thread_glove(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const wearer: IAutoMovieMotionHumanPerformer = {
    body,
    subject: "wearer",
    at: origin,
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const rest = new AutoMovieMotionHumanPerformance({
    seed: "glove",
    performers: [wearer],
    props: [],
    composition: { type: "sequence", parts: [] },
  });
  const bones: IAutoMovieResolvedBones = rest.bones(wearer.subject)(0);
  const shoulder: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
  const centre: IAutoMovieVector3 = {
    x: shoulder.x + 0.09,
    y: shoulder.y - 0.3,
    z: shoulder.z + 0.34,
  };
  const grip: IAutoMovieVector3 = socket(
    bones,
    "rightHand",
    body.surfaces.sockets.gripRight.point,
  );
  const garment: IGloveFixture = fixture(wearer, grip, centre, 0.137, 0.116);
  const source: AutoMovieMotionHumanPerformance = perform(wearer, garment);
  const displayed: AutoMovieMotionHumanPerformance = perform(
    wearer,
    garment,
    source,
  );
  const cloth = displayed.softRim(garment.glove.subject, "cuff");
  const original = source.softRim(garment.glove.subject, "cuff");
  const show = displayed.bones(wearer.subject);
  const hold = displayed.bones(garment.holder.subject);
  const skin: IAutoMovieVector3 = body.surfaces.sockets.palmLeft.point;
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  const crossing: IAutoMovieVector3 = socket(show(opening), "leftHand", skin);
  const outline: IAutoMoviePlanarPoint = AutoMovieEnginePlanarGeometry.outlineCentroid(
    cloth(opening),
  );
  const findings: string[] = [];
  if (!vclose(crossing, { ...outline, z: centre.z }, tolerance))
    findings.push(`the palm missed the off-grid cuff centre by ${vector.distance(crossing, { ...outline, z: centre.z })} m`);
  const cuffShift: number = Math.max(
    ...cloth(opening).map((point, index) => vector.distance(point, cloth(0)[index]!)),
  );
  if (cuffShift < 0.015) findings.push(`the simulated cuff flexed by only ${cuffShift} m`);

  const supported: readonly AutoMovieHumanoidBone[] = ["leftFoot", "rightFoot"];
  const digits = body.colliders.segments.filter(({ bone }) =>
    /^left(?:Hand|Thumb|Index|Middle|Ring|Little)/.test(bone),
  );
  const prepared = digits.flatMap(({ bone, shapes, offset, rotation }) =>
    shapes.map((shape) => ({
      bone: bone as AutoMovieHumanoidBone,
      bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
      distance: AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
        shape,
      ),
      local: { position: offset, rotation },
    })),
  );
  assert.ok(prepared.some(({ bone }) => bone === "leftThumbDistal"));
  assert.ok(prepared.some(({ bone }) => bone === "leftLittleDistal"));
  const heldAt: IAutoMovieVector3 = garment.marker;
  const leftWall: number = centre.x - 0.137;
  const rightWall: number = centre.x + 0.137;
  for (const time of [ready, opening, clear, end]) {
    const rim: IAutoMovieVector3[] = cloth(time);
    const shown: IAutoMovieResolvedBones = show(time);
    for (const bone of supported) {
      const index: number = AutoMovieEngineBoneIndex[bone];
      if (!vclose(shown[index]!.worldPosition, bones[index]!.worldPosition, tolerance))
        findings.push(`${bone} lost its support at ${time} s`);
    }
    const holding: IAutoMovieVector3 = socket(
      hold(time),
      "rightHand",
      body.surfaces.sockets.gripRight.point,
    );
    if (!vclose(rim[0]!, holding, tolerance) || !vclose(holding, heldAt, tolerance))
      findings.push(`the independent holding hand lost its cuff point at ${time} s`);
    if (rim.some((point, i) => !vclose(point, original(time)[i]!, tolerance)))
      findings.push(`the wearer changed the independently solved cuff at ${time} s`);
    for (const piece of prepared) {
      const frame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
        shown[AutoMovieEngineBoneIndex[piece.bone]]!,
      );
      const pose: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(frame)(
        piece.local,
      );
      const distance = piece.distance(pose);
      for (const [index, point] of rim.entries()) {
        const gap: number = distance(point, rim[(index + 1) % rim.length]!);
        if (gap < tolerance) findings.push(`${piece.bone} has only ${gap} m clearance at ${time} s`);
      }
      const { min, max } = piece.bounds(pose);
      if (time === ready && max.z >= centre.z)
        findings.push(`${piece.bone} reached the cuff before insertion`);
      if (time >= clear && (min.z <= centre.z || max.z >= centre.z + chamber ||
          min.x <= leftWall || max.x >= rightWall ||
          min.y <= centre.y - 0.116 || max.y >= centre.y + 0.116))
        findings.push(`${piece.bone} was outside the common fabric chamber at ${time} s`);
    }
  }
  assert.deepEqual(findings, []);

  const narrow: IGloveFixture = fixture(wearer, grip, centre, 0.022, 0.018);
  const tight: AutoMovieMotionHumanPerformance = perform(wearer, narrow);
  assert.throws(() => perform(wearer, narrow, tight), (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.kind === "affordance" &&
    error.axis === "opening" && error.reason.includes("clearance"));
}

function perform(
  wearer: IAutoMovieMotionHumanPerformer,
  { glove, holder, guide }: IGloveFixture,
  source?: AutoMovieMotionHumanPerformance,
): AutoMovieMotionHumanPerformance {
  const particles = source?.soft(glove.subject);
  function stopped(context: IAutoMovieMotionHumanActionContext, length: number): IAutoMovieMotionHumanPrepared {
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "wait", length, fixed: true, event: false }],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [],
    });
  }
  return new AutoMovieMotionHumanPerformance({
    seed: "glove", performers: [wearer, holder], props: [glove, guide],
    composition: AutoMovieEngineComposition.parallel(
      AutoMovieMotionHumanChain.subject(holder.subject).play({
        name: "hold", params: {}, template: (context): IAutoMovieMotionHumanPrepared => stopped(context, end),
      }).node,
      AutoMovieMotionHumanChain.subject(wearer.subject).play({
        name: "wait", params: {}, template: (context): IAutoMovieMotionHumanPrepared => stopped(context, 0.37),
      }).play({
        name: "insert", params: {},
        template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
          const phases = AutoMovieMotionHumanPhases.sequence(context, {
            phases: [
              { name: "approach", length: 0.62, fixed: true, event: false },
              { name: "ready", length: 0.23, fixed: true, event: false },
              { name: "opening", length: 0.28, fixed: true, event: false },
              { name: "clear", length: 0.12, fixed: true, event: false },
            ],
          });
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases, base: AutoMovieMotionHumanBase.entered(context, { phases }),
            parts: particles === undefined ? [] : [AutoMovieMotionHumanReach.thread(context, {
              phases, times: { opening: "opening", clear: "clear" },
              limb: "leftArm", garment: glove.subject, opening: "cuff",
              material: { ready: "ready", end: source!.end, glove: { particles } },
            })],
          });
        },
      }).node,
    ),
  });
}

/** The common chamber terminates at five separate, closed digit pockets. */
function fixture(
  wearer: IAutoMovieMotionHumanPerformer,
  grip: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  breadth: number,
  thickness: number,
): IGloveFixture {
  const width: number = 11;
  const height: number = 3;
  const nodes: IAutoMovieVector3[] = [];
  const indices: number[] = [];
  function point(x: number, y: number, z: number): number {
    return nodes.push({
      x: centre.x + breadth * (2 * x / width - 1),
      y: centre.y + thickness * (2 * y / height - 1),
      z: centre.z + z,
    }) - 1;
  }
  function face(a: number, b: number, c: number, d: number): void {
    indices.push(a, b, c, a, c, d);
  }
  const boundary: [number, number][] = [];
  for (let x: number = 0; x < width; ++x) boundary.push([x, 0]);
  for (let y: number = 0; y < height; ++y) boundary.push([width, y]);
  for (let x: number = width; x > 0; --x) boundary.push([x, height]);
  for (let y: number = height; y > 0; --y) boundary.push([0, y]);
  const cuff: number[] = boundary.map(([x, y]): number => point(x, y, 0));
  const seam: number[] = boundary.map(([x, y]): number =>
    point(x, y, chamber / 2),
  );
  const front: number[][] = Array.from(
    { length: height + 1 },
    (_, y): number[] =>
      Array.from({ length: width + 1 }, (_, x): number => point(x, y, chamber)),
  );
  const outer: number[] = boundary.map(([x, y]): number => front[y]![x]!);
  for (const [i, first] of cuff.entries()) {
    const next: number = (i + 1) % cuff.length;
    face(first, cuff[next]!, seam[next]!, seam[i]!);
    face(seam[i]!, seam[next]!, outer[next]!, outer[i]!);
  }
  for (let y: number = 0; y < height; ++y)
    for (let x: number = 0; x < width; ++x) {
      const ring: number[] = [
        front[y]![x]!,
        front[y]![x + 1]!,
        front[y + 1]![x + 1]!,
        front[y + 1]![x]!,
      ];
      if ((y !== 1 || ![1, 3, 5, 7].includes(x)) && (y !== 0 || x !== 9)) {
        const [a, b, c, d] = ring;
        face(a!, b!, c!, d!);
        continue;
      }
      const tip: number[] = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].map(
        ([column, row]): number =>
          point(column!, row!, chamber + (y === 0 ? 0.037 : 0.058)),
      );
      for (const [i, first] of ring.entries()) {
        const next: number = (i + 1) % ring.length;
        face(first, ring[next]!, tip[next]!, tip[i]!);
      }
      const [a, b, c, d] = tip;
      face(a!, b!, c!, d!);
    }

  const pick: number = cuff[width]!;
  const ear: number = cuff[width + height]!;
  const marker: IAutoMovieVector3 = nodes[pick]!;
  const corner: IAutoMovieVector3 = nodes[ear]!;
  const holder: IAutoMovieMotionHumanPerformer = {
    ...wearer,
    subject: "holder",
    at: vector.subtract(marker, grip),
  };
  const guide: IAutoMovieMotionHumanProp = {
    subject: "cuff-guide",
    frame: { position: corner, rotation },
    points: {},
    motion(t: number): IAutoMovieRigidTransform {
      return {
        position: {
          ...corner,
          y: corner.y - Math.min(thickness * 0.22, 0.028) * (t / end),
        },
        rotation,
      };
    },
  };
  const anchors: IAutoMovieSoftAnchor[] = nodes.map((_, particle): IAutoMovieSoftAnchor => {
    if (particle === pick) return {
      id: "holding-hand", particle, position: null,
      binding: { kind: "actor-bone", actor: holder.subject, bone: "rightHand", offset: wearer.body.surfaces.sockets.gripRight.point },
    };
    if (particle === ear) return {
      id: "flexing-cuff", particle, position: null,
      binding: { kind: "node", node: guide.subject, offset: origin },
    };
    return { id: `staging-${particle}`, particle, position: null };
  });
  const glove: IAutoMovieMotionHumanProp = {
    subject: "glove",
    frame: { position: origin, rotation },
    points: {},
    soft: {
      type: "indexed-cloth",
      version: 1,
      id: "glove-fabric",
      units: "meter",
      rest: nodes.flatMap(({ x, y, z }): number[] => [x, y, z]),
      mass: nodes.map((): number => 0.004),
      indices,
      rims: { cuff: pick },
      anchors,
      states: [],
      colliders: [],
      wind: null,
      selfCollision: false,
      solver: {
        fixedStepDuration: 0.04,
        gravity: { x: 0, y: -2, z: 0 },
        drag: 0.06,
        iterations: 4,
        stretchCompliance: 0.004,
        referenceSpeed: 0.025,
        maxSteps: 64,
      },
    },
  };
  return { glove, holder, guide, marker };
}

function socket(
  bones: IAutoMovieResolvedBones,
  bone: AutoMovieHumanoidBone,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineRigidTransform.preparePoint(
    AutoMovieEngineRigidTransform.bone(bones[AutoMovieEngineBoneIndex[bone]]!),
  )(point);
}

interface IGloveFixture {
  glove: IAutoMovieMotionHumanProp;
  holder: IAutoMovieMotionHumanPerformer;
  guide: IAutoMovieMotionHumanProp;
  marker: IAutoMovieVector3;
}
