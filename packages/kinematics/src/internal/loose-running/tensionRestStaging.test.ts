import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieRigLooseCord,
  IAutoMovieRigSite,
  IAutoMovieRoutePlan,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { ILooseRequest } from "./ILooseRequest";
import { simulateLoose } from "./simulateLoose";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function vectorSub(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

/** Independent hand equilibrium for the symmetric 3-rod, 9-cord Snelson tensegrity prism. */
function solveSnelsonTensegrity(
  radius: number,
  height: number,
  prestressDensity: number,
  cableStretch: number,
): {
  readonly bottom: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  readonly top: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  readonly rodLength: number;
  readonly horizontalLength: number;
  readonly verticalLength: number;
  readonly horizontalRest: number;
  readonly verticalRest: number;
} {
  const sqrt3 = Math.sqrt(3);
  const horizontalLength = sqrt3 * radius;
  const verticalLength = Math.sqrt(height * height + (2 - sqrt3) * radius * radius);
  const rodLength = Math.sqrt(height * height + (2 + sqrt3) * radius * radius);
  const horizontalTension = prestressDensity * radius;
  const verticalTension = prestressDensity * verticalLength;
  const horizontalRest = (cableStretch * horizontalLength) / (cableStretch + horizontalTension);
  const verticalRest = (cableStretch * verticalLength) / (cableStretch + verticalTension);

  const cx = horizontalLength / 2;
  const cz = radius / 2;
  const baseAngle = (-5 * Math.PI) / 6;
  const twist = Math.PI / 6;
  const ringPoint = (index: number, offset: number, y: number): IAutoMovieVector3 => {
    const phi = baseAngle + offset + (2 * Math.PI * index) / 3;
    return { x: cx + radius * AutoMovieGeometryMath.cos(phi), y, z: cz + radius * AutoMovieGeometryMath.sin(phi) };
  };
  return {
    bottom: [ringPoint(0, 0, 0), ringPoint(1, 0, 0), ringPoint(2, 0, 0)],
    top: [ringPoint(0, twist, height), ringPoint(1, twist, height), ringPoint(2, twist, height)],
    rodLength,
    horizontalLength,
    verticalLength,
    horizontalRest,
    verticalRest,
  };
}

/** Independent discrete force equilibrium of an N-segment inextensible bridge cable under nodal loads. */
function solveDiscreteBridgeEquilibrium(
  span: number,
  segmentLengths: readonly number[],
  downwardLoads: readonly number[],
): {
  readonly nodes: readonly IAutoMovieVector3[];
  readonly horizontalPull: number;
  readonly leftSupportPull: number;
} {
  const count = segmentLengths.length;
  let totalLoad = 0;
  for (const w of downwardLoads) totalLoad += w;

  const solveV1 = (h: number): number => {
    let lo = -totalLoad;
    let hi = 0;
    for (let iter = 0; iter < 100; ++iter) {
      const mid = (lo + hi) / 2;
      let v = mid;
      let sumY = 0;
      for (let k = 0; k < count; ++k) {
        if (k > 0) v += downwardLoads[k - 1]!;
        sumY += (segmentLengths[k]! * v) / Math.sqrt(h * h + v * v);
      }
      if (sumY < 0) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };

  let loH = 1e-6 * Math.max(1, totalLoad);
  let hiH = 1e6 * Math.max(1, totalLoad);
  for (let iter = 0; iter < 120; ++iter) {
    const midH = (loH + hiH) / 2;
    let v = solveV1(midH);
    let dx = 0;
    for (let k = 0; k < count; ++k) {
      if (k > 0) v += downwardLoads[k - 1]!;
      dx += (segmentLengths[k]! * midH) / Math.sqrt(midH * midH + v * v);
    }
    if (dx < span) loH = midH;
    else hiH = midH;
  }
  const horizontalPull = (loH + hiH) / 2;
  const v1 = solveV1(horizontalPull);
  const nodes: IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }];
  let x = 0;
  let y = 0;
  let v = v1;
  for (let k = 0; k < count; ++k) {
    if (k > 0) v += downwardLoads[k - 1]!;
    const t = Math.sqrt(horizontalPull * horizontalPull + v * v);
    x += (segmentLengths[k]! * horizontalPull) / t;
    y += (segmentLengths[k]! * v) / t;
    nodes.push({ x, y, z: 0 });
  }
  return {
    nodes,
    horizontalPull,
    leftSupportPull: Math.sqrt(horizontalPull * horizontalPull + v1 * v1),
  };
}

/** Extract ordered world-space 3D nodes at frame 0 from a settled `IAutoMovieStagedLoose` cord part. */
function readSettledNodes(
  places: Float32Array | Float64Array,
  pointCount: number,
): readonly IAutoMovieVector3[] {
  const nodes: IAutoMovieVector3[] = [];
  for (let i = 0; i < pointCount; ++i) {
    nodes.push({
      x: places[3 * i]!,
      y: places[3 * i + 1]!,
      z: places[3 * i + 2]!,
    });
  }
  return nodes;
}

describe("F21 author-level Kinematics tension rest staging", (): void => {
  test("settles an authored three-rod nine-cord tensegrity toy to its exact Snelson equilibrium", (): void => {
    const radius = 0.5;
    const height = 1.0;
    const prestressDensity = 200;
    const cableStretch = 2000;
    const ref = solveSnelsonTensegrity(radius, height, prestressDensity, cableStretch);
    const shortestHolding = Math.min(ref.horizontalLength, ref.verticalLength, ref.rodLength);

    const runToy = (restScale: number): {
      readonly bottom: readonly IAutoMovieVector3[];
      readonly top: readonly IAutoMovieVector3[];
      readonly initialBottom: readonly IAutoMovieVector3[];
      readonly initialTop: readonly IAutoMovieVector3[];
    } => {
      // Perturbed starting shape (+14% radius, -12% height, 48 deg twist) far from 30 deg equilibrium.
      const sqrt3 = Math.sqrt(3);
      const startRadius = radius * 1.14;
      const startHeight = height * 0.88;
      const startTwist = (48 * Math.PI) / 180;
      const baseAngle = (-5 * Math.PI) / 6;
      const startCx = (sqrt3 * startRadius) / 2;
      const startCz = startRadius / 2;
      const initialBottom: IAutoMovieVector3[] = [0, 1, 2].map((k) => {
        const phi = baseAngle + (2 * Math.PI * k) / 3;
        return { x: startCx + startRadius * AutoMovieGeometryMath.cos(phi), y: 0, z: startCz + startRadius * AutoMovieGeometryMath.sin(phi) };
      });
      const rawTop: IAutoMovieVector3[] = [0, 1, 2].map((k) => {
        const phi = baseAngle + startTwist + (2 * Math.PI * k) / 3;
        return { x: startCx + startRadius * AutoMovieGeometryMath.cos(phi), y: startHeight, z: startCz + startRadius * AutoMovieGeometryMath.sin(phi) };
      });
      const initialTop: IAutoMovieVector3[] = [ZERO, ZERO, ZERO];
      const rodCords: IAutoMovieRigLooseCord[] = [];
      const sites: IAutoMovieRigSite[] = [
        { id: "anchor", on: { type: "link", id: "root", frame: TRIAL_ORIGIN }, surface: { type: "point" } },
      ];
      for (let k = 0; k < 3; ++k) {
        const b = initialBottom[k]!;
        const tIdx = (k + 1) % 3;
        const d = vectorSub(rawTop[tIdx]!, b);
        const len = Math.sqrt(d.x * d.x + d.y * d.y + d.z * d.z);
        const t: IAutoMovieVector3 = {
          x: b.x + (d.x * ref.rodLength) / len,
          y: b.y + (d.y * ref.rodLength) / len,
          z: b.z + (d.z * ref.rodLength) / len,
        };
        initialTop[tIdx] = t;
        rodCords.push({
          type: "cord",
          id: `rod-${k}`,
          material: "steel",
          closed: false,
          radius: 0.008,
          density: 0.2,
          stretch: null,
          bend: 0,
          twist: 0,
          damping: 0,
          rest: Float64Array.of(b.x, b.y, b.z, t.x, t.y, t.z),
          fixed: [],
        });
        sites.push(
          { id: `bottom-${k}`, on: { type: "loose", id: `rod-${k}`, points: [{ index: 0, weight: 1 }] }, surface: { type: "point" } },
          { id: `top-${tIdx}`, on: { type: "loose", id: `rod-${k}`, points: [{ index: 1, weight: 1 }] }, surface: { type: "point" } },
        );
      }

      const rig: IAutoMovieRig = {
        type: "rig",
        id: "snelson-toy",
        materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
        links: [{ id: "root", mass: null, solids: [] }],
        joints: [],
        sites,
        loose: rodCords,
      };
      const whole = spanOf(atMoment("begin"), atMoment("end"));
      const statements: IAutoMovieStagingStatement[] = [
        momentAt("begin", 0),
        momentAt("end", 0.05),
        // Exact isostatic 6-DOF boundary on the bottom triangle (matching Physics tensionRest.test.ts):
        // absent directions are held at 0; open directions remain free.
        {
          type: "relation",
          id: "pin-b0",
          during: whole,
          meet: "frames",
          a: onBody("toy", "anchor"),
          b: onBody("toy", "bottom-0"),
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        },
        {
          type: "relation",
          id: "pin-b1",
          during: whole,
          meet: "frames",
          a: onBody("toy", "anchor"),
          b: onBody("toy", "bottom-1"),
          hold: { x: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        },
        {
          type: "relation",
          id: "pin-b2",
          during: whole,
          meet: "frames",
          a: onBody("toy", "anchor"),
          b: onBody("toy", "bottom-2"),
          hold: { x: { type: "open" }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        },
      ];
      for (let k = 0; k < 3; ++k) {
        const next = (k + 1) % 3;
        statements.push(
          {
            type: "influence",
            id: `tie-b-${k}`,
            when: whole,
            law: {
              type: "tie",
              a: onBody("toy", `bottom-${k}`),
              b: onBody("toy", `bottom-${next}`),
              length: ref.horizontalRest * restScale,
              stretch: cableStretch,
              damping: 0,
            },
          },
          {
            type: "influence",
            id: `tie-t-${k}`,
            when: whole,
            law: {
              type: "tie",
              a: onBody("toy", `top-${k}`),
              b: onBody("toy", `top-${next}`),
              length: ref.horizontalRest * restScale,
              stretch: cableStretch,
              damping: 0,
            },
          },
          {
            type: "influence",
            id: `tie-v-${k}`,
            when: whole,
            law: {
              type: "tie",
              a: onBody("toy", `bottom-${k}`),
              b: onBody("toy", `top-${k}`),
              length: ref.verticalRest * restScale,
              stretch: cableStretch,
              damping: 0,
            },
          },
        );
      }

      const staging: IAutoMovieStaging = {
        ...TRIAL_SETTING,
        id: `snelson-${restScale}`,
        gravity: ZERO,
        tolerance: { distance: 1e-4, angle: 0.05, time: 0.001 },
        end: atMoment("end"),
        bodies: [{
          ...placeBody("toy", rig, {}, true),
          settles: true,
          simulates: ["rod-0", "rod-1", "rod-2"],
        }],
        statements,
      };
      return withTimed(staging, (timed) => {
        const { from, to } = timed.staging.bodies[0]!;
        const life = { start: 0, end: 0.05 };
        const pieces: readonly IAutoMovieResolvedPieces[] = [{
          body: 0,
          interval: life,
          holder: -1,
          place: standCurve("place", [0, 0, 0], life),
          attitude: standCurve("attitude", [0, 0, 0, 1], life),
          coordinates: [],
          still: new Float64Array(0),
        }];
        const request: ILooseRequest = {
          members: [0, 1, 2].map((loose) => ({ part: { body: 0, link: null, loose }, from, to })),
          leaders: Int32Array.of(0),
          readers: new Int32Array(0),
          from,
          to,
        };
        const result = simulateLoose(timed, { pieces }, request, 0.05, null);
        assert.equal(
          result.success,
          true,
          result.success ? "" : JSON.stringify(result.errors.map(({ kind, reason }) => ({ kind, reason }))),
        );
        const parts = result.value.loose[0]!.parts;
        assert.equal(parts.length, 3);
        const bottom: IAutoMovieVector3[] = [];
        const top: IAutoMovieVector3[] = [ZERO, ZERO, ZERO];
        for (let k = 0; k < 3; ++k) {
          const nodes = readSettledNodes(parts[k]!.places, parts[k]!.points);
          bottom.push(nodes[0]!);
          top[(k + 1) % 3] = nodes[1]!;
        }
        return { bottom, top, initialBottom, initialTop };
      });
    };

    const settled = runToy(1);
    // Starting perturbed layout must fail the 0.5% shortest-holding-length policy.
    const initialPassesAll = [0, 1, 2].every(
      (k) =>
        AutoMovieGeometryTolerance.withinPosition(settled.initialBottom[k]!, ref.bottom[k]!, shortestHolding) &&
        AutoMovieGeometryTolerance.withinPosition(settled.initialTop[k]!, ref.top[k]!, shortestHolding),
    );
    assert.equal(initialPassesAll, false, "perturbed starting layout must start far outside 0.5% equilibrium");

    // Settled author-level staging must place every node within 0.5% of shortest holding length.
    for (let k = 0; k < 3; ++k) {
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(settled.bottom[k]!, ref.bottom[k]!, shortestHolding),
        true,
        `bottom[${k}] exceeded 0.5% of shortest holding length ${shortestHolding}`,
      );
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(settled.top[k]!, ref.top[k]!, shortestHolding),
        true,
        `top[${k}] exceeded 0.5% of shortest holding length ${shortestHolding}`,
      );
    }

    // Discriminating control: shortening the 9 cable rest lengths by 15% changes the settled shape beyond 0.5%.
    const tighter = runToy(0.85);
    const tighterMatchesOriginal = [0, 1, 2].every(
      (k) =>
        AutoMovieGeometryTolerance.withinPosition(tighter.bottom[k]!, ref.bottom[k]!, shortestHolding) &&
        AutoMovieGeometryTolerance.withinPosition(tighter.top[k]!, ref.top[k]!, shortestHolding),
    );
    assert.equal(tighterMatchesOriginal, false, "wrong rest-length control must diverge beyond 0.5%");
  });

  test("settles an authored 20 m rope bridge under deck and two-walker loads and exposes deck spine points for route readers", (): void => {
    const span = 20;
    const segments = 20;
    const dx = span / segments;
    const uniformSag = 1.0;
    // Parabolic arch y(x) = -4*d*(x/L)*(1 - x/L) sets exact inextensible segment lengths for 1 m uniform sag.
    const restCoords: number[] = [];
    const segmentLengths: number[] = [];
    for (let i = 0; i <= segments; ++i) {
      const x = i * dx;
      const y = -4 * uniformSag * (x / span) * (1 - x / span);
      restCoords.push(x, y, 0);
      if (i > 0) {
        const px = (i - 1) * dx;
        const py = -4 * uniformSag * (px / span) * (1 - px / span);
        segmentLengths.push(Math.hypot(x - px, y - py));
      }
    }
    const minSegLen = Math.min(...segmentLengths);
    const deckLoadPerNode = 100 * dx; // 100 N/m horizontal load * 1 m bay = 100 N per interior node.

    const runBridge = (extraLoads: ReadonlyMap<number, number>): {
      readonly spine: readonly IAutoMovieVector3[];
      readonly ref: ReturnType<typeof solveDiscreteBridgeEquilibrium>;
    } => {
      const downwardLoads = Array.from(
        { length: segments - 1 },
        (_, idx) => deckLoadPerNode + (extraLoads.get(idx + 1) ?? 0),
      );
      const ref = solveDiscreteBridgeEquilibrium(span, segmentLengths, downwardLoads);

      // Start the cord in a straight flat line at y = 0 (unloaded) so settling must discover the true sagged shape.
      const flatRest = new Float64Array(restCoords);
      const sites: IAutoMovieRigSite[] = [
        { id: "origin", on: { type: "link", id: "root", frame: TRIAL_ORIGIN }, surface: { type: "point" } },
      ];
      for (let i = 1; i < segments; ++i) {
        sites.push({
          id: `node-${i}`,
          on: { type: "loose", id: "deck", points: [{ index: i, weight: 1 }] },
          surface: { type: "point" },
        });
      }
      const rig: IAutoMovieRig = {
        type: "rig",
        id: "rope-bridge",
        materials: [{ id: "rope", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
        links: [{ id: "root", mass: null, solids: [] }],
        joints: [],
        sites,
        loose: [{
          type: "cord",
          id: "deck",
          material: "rope",
          closed: false,
          radius: 0.02,
          density: 1e-4,
          stretch: null,
          bend: 0,
          twist: 0,
          damping: 0.5,
          rest: flatRest,
          fixed: [{ link: "root", points: Uint32Array.of(0, segments) }],
        }],
      };
      const whole = spanOf(atMoment("begin"), atMoment("end"));
      const statements: IAutoMovieStagingStatement[] = [
        momentAt("begin", 0),
        momentAt("end", 0.05),
        ...downwardLoads.map((forceN, idx): IAutoMovieStagingStatement => ({
          type: "influence",
          id: `load-${idx + 1}`,
          when: whole,
          law: {
            type: "force",
            at: onBody("bridge", `node-${idx + 1}`),
            in: onBody("bridge", "origin"),
            force: { x: 0, y: -forceN, z: 0 },
          },
        })),
      ];
      const staging: IAutoMovieStaging = {
        ...TRIAL_SETTING,
        id: `bridge-${extraLoads.size}`,
        gravity: ZERO,
        tolerance: { distance: 1e-4, angle: 0.05, time: 0.001 },
        end: atMoment("end"),
        bodies: [{
          ...placeBody("bridge", rig, {}, true),
          settles: true,
          simulates: ["deck"],
        }],
        statements,
      };
      return withTimed(staging, (timed) => {
        const { from, to } = timed.staging.bodies[0]!;
        const life = { start: 0, end: 0.05 };
        const pieces: readonly IAutoMovieResolvedPieces[] = [{
          body: 0,
          interval: life,
          holder: -1,
          place: standCurve("place", [0, 0, 0], life),
          attitude: standCurve("attitude", [0, 0, 0, 1], life),
          coordinates: [],
          still: new Float64Array(0),
        }];
        const request: ILooseRequest = {
          members: [{ part: { body: 0, link: null, loose: 0 }, from, to }],
          leaders: Int32Array.of(0),
          readers: new Int32Array(0),
          from,
          to,
        };
        const result = simulateLoose(timed, { pieces }, request, 0.05, null);
        assert.equal(
          result.success,
          true,
          result.success ? "" : JSON.stringify(result.errors.map(({ kind, reason }) => ({ kind, reason }))),
        );
        const part = result.value.loose[0]!.parts[0]!;
        const spine = readSettledNodes(part.places, part.points);
        assert.equal(spine.length, segments + 1);
        return { spine, ref };
      });
    };

    // 1. Uniform 100 N/m deck load (hand reference: H ~ 5000 N, support pull ~ 5099 N, 1 m sag).
    const uniform = runBridge(new Map());
    assert.ok(Math.abs(uniform.ref.horizontalPull - 5000) < 30, `expected H ~ 5000 N, got ${uniform.ref.horizontalPull}`);
    assert.ok(Math.abs(uniform.ref.leftSupportPull - 5099) < 30, `expected T ~ 5099 N, got ${uniform.ref.leftSupportPull}`);
    for (let i = 0; i <= segments; ++i) {
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(uniform.spine[i]!, uniform.ref.nodes[i]!, minSegLen),
        true,
        `uniform bridge node[${i}] exceeded 0.5% of segment length ${minSegLen}`,
      );
    }

    // 2. Deck + two asymmetric walkers (800 N each at 6 m and 13 m): settles to loaded equilibrium
    //    and diverges beyond 0.5% from the unloaded uniform profile so route readers see the loaded deck.
    const walked = runBridge(new Map([[6, 800], [13, 800]]));
    for (let i = 0; i <= segments; ++i) {
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(walked.spine[i]!, walked.ref.nodes[i]!, minSegLen),
        true,
        `two-walker bridge node[${i}] exceeded 0.5% of segment length ${minSegLen}`,
      );
    }
    assert.equal(
      AutoMovieGeometryTolerance.withinPosition(walked.spine[6]!, uniform.spine[6]!, minSegLen),
      false,
      "two-walker loaded deck must diverge from unloaded deck",
    );
    assert.ok(walked.spine[6]!.y < uniform.spine[6]!.y, "walker at 6 m must pull deck downward");

    // 3. Feed neutral settled spine points into Geometry's public loaded-deck ground + route consumer
    //    and confirm ground + route track the exact loaded deck at nodes 6 and 13, strictly below unloaded control.
    const uniformDeck = AutoMovieGeometryEnvironment.prepareLoadedDeck({
      entryId: "bridge",
      spaceId: "bridge/deck",
      width: 1.6,
      nodes: uniform.spine,
    });
    const walkedDeck = AutoMovieGeometryEnvironment.prepareLoadedDeck({
      entryId: "bridge",
      spaceId: "bridge/deck",
      width: 1.6,
      nodes: walked.spine,
    });
    assert.equal(uniformDeck.success, true, "uniform deck must prepare cleanly");
    assert.equal(walkedDeck.success, true, "walked deck must prepare cleanly");
    for (const nodeIdx of [6, 13] as const) {
      const x = walked.spine[nodeIdx]!.x;
      const walkedGround = walkedDeck.value.ground({ spaceId: "bridge/deck", x, z: 0 });
      const uniformGround = uniformDeck.value.ground({ spaceId: "bridge/deck", x, z: 0 });
      assert.ok(walkedGround !== null && uniformGround !== null, `deck ground hit expected at node ${nodeIdx}`);
      assert.ok(
        Math.abs(walkedGround.height - walked.spine[nodeIdx]!.y) <= 1e-6,
        `loaded deck ground at node ${nodeIdx} must match settled spine height`,
      );
      assert.ok(
        walkedGround.height < uniformGround.height - 0.01,
        `loaded deck ground at node ${nodeIdx} (${walkedGround.height}) must sit strictly below unloaded control (${uniformGround.height})`,
      );
    }
    const walkerBody: IAutoMovieRoutePlan.IBody = {
      shapes: [{
        id: "walker",
        kind: "capsule",
        material: "body",
        radius: 0.22,
        halfLength: 0.63,
        transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
      contacts: [{ x: 0, z: 0 }],
      turning: { radius: 0, courses: [0] },
      slope: 0.6,
      step: 0.25,
      gap: 0.15,
    };
    const routeTo = (
      deck: AutoMovieGeometryEnvironment.ILoadedDeckReader,
      fromNode: IAutoMovieVector3,
      toNode: IAutoMovieVector3,
    ) => {
      const route = deck.route({
        body: walkerBody,
        from: { position: fromNode, heading: 90 },
        to: { position: toNode, heading: 90 },
        spacing: 0.5,
        most: 256,
      });
      assert.equal(route.success, true, route.success ? "" : JSON.stringify(route.errors));
      return route.value;
    };
    // Full-span route across the loaded bridge completes cleanly, and routes targeting
    // nodes 6 and 13 land on the exact loaded deck elevations strictly below the unloaded control.
    const fullWalked = routeTo(walkedDeck.value, walked.spine[1]!, walked.spine[19]!);
    assert.ok(fullWalked.pieces.length >= 1);
    for (const nodeIdx of [6, 13] as const) {
      const walkedEnd = routeTo(walkedDeck.value, walked.spine[1]!, walked.spine[nodeIdx]!).pieces.at(-1)!.to.position;
      const uniformEnd = routeTo(uniformDeck.value, uniform.spine[1]!, uniform.spine[nodeIdx]!).pieces.at(-1)!.to.position;
      assert.ok(
        Math.abs(walkedEnd.y - walked.spine[nodeIdx]!.y) <= 1e-6,
        `walked route end at node ${nodeIdx} (y=${walkedEnd.y}) must match settled loaded spine (${walked.spine[nodeIdx]!.y})`,
      );
      assert.ok(
        walkedEnd.y < uniformEnd.y - 0.01,
        `walked route end at node ${nodeIdx} (${walkedEnd.y}) must sit strictly below unloaded route control (${uniformEnd.y})`,
      );
    }
  });

  test("settles three free rigid cylinder rods on nine elastic ties from authored initial poses via ISettledStart", (): void => {
    const radius = 0.5;
    const height = 1.0;
    const prestressDensity = 200;
    const cableStretch = 2000;
    const ref = solveSnelsonTensegrity(radius, height, prestressDensity, cableStretch);
    const shortestHolding = Math.min(ref.horizontalLength, ref.verticalLength, ref.rodLength);
    const halfRod = ref.rodLength / 2;
    const rodRadius = 0.008;
    const rodMass = 0.2 * ref.rodLength;
    const transverse = (rodMass * (3 * rodRadius * rodRadius + ref.rodLength * ref.rodLength)) / 12;
    const axial = 0.5 * rodMass * rodRadius * rodRadius;

    const quaternionFromYAxis = (u: IAutoMovieVector3): IAutoMovieQuaternion => {
      const qx = u.z;
      const qy = 0;
      const qz = -u.x;
      const qw = 1 + u.y;
      const norm = Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
      return { x: qx / norm, y: qy / norm, z: qz / norm, w: qw / norm };
    };

    const sqrt3 = Math.sqrt(3);
    const startRadius = radius * 1.14;
    const startHeight = height * 0.88;
    const startTwist = (48 * Math.PI) / 180;
    const baseAngle = (-5 * Math.PI) / 6;
    const startCx = (sqrt3 * startRadius) / 2;
    const startCz = startRadius / 2;
    const initialBottom: IAutoMovieVector3[] = [0, 1, 2].map((k) => {
      const phi = baseAngle + (2 * Math.PI * k) / 3;
      return { x: startCx + startRadius * AutoMovieGeometryMath.cos(phi), y: 0, z: startCz + startRadius * AutoMovieGeometryMath.sin(phi) };
    });
    const rawTop: IAutoMovieVector3[] = [0, 1, 2].map((k) => {
      const phi = baseAngle + startTwist + (2 * Math.PI * k) / 3;
      return { x: startCx + startRadius * AutoMovieGeometryMath.cos(phi), y: startHeight, z: startCz + startRadius * AutoMovieGeometryMath.sin(phi) };
    });

    const anchorRig: IAutoMovieRig = {
      type: "rig",
      id: "anchor-rig",
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [{ id: "root", mass: null, solids: [] }],
      joints: [],
      sites: [{ id: "anchor", on: { type: "link", id: "root", frame: TRIAL_ORIGIN }, surface: { type: "point" } }],
    };

    const rodBodies: IAutoMovieStagingBody[] = [
      placeBody("frame", anchorRig, {}, true),
    ];
    for (let k = 0; k < 3; ++k) {
      const b = initialBottom[k]!;
      const tIdx = (k + 1) % 3;
      const d = vectorSub(rawTop[tIdx]!, b);
      const len = Math.sqrt(d.x * d.x + d.y * d.y + d.z * d.z);
      const u: IAutoMovieVector3 = { x: d.x / len, y: d.y / len, z: d.z / len };
      const t: IAutoMovieVector3 = { x: b.x + u.x * ref.rodLength, y: b.y + u.y * ref.rodLength, z: b.z + u.z * ref.rodLength };
      const center: IAutoMovieVector3 = { x: (b.x + t.x) / 2, y: (b.y + t.y) / 2, z: (b.z + t.z) / 2 };
      const rotation = quaternionFromYAxis(u);
      const rodRig: IAutoMovieRig = {
        type: "rig",
        id: `free-rod-${k}`,
        materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
        links: [{
          id: "rod",
          mass: { mass: rodMass, centre: ZERO, moments: { x: transverse, y: axial, z: transverse }, products: ZERO },
          solids: [{
            kind: "cylinder",
            id: `rod-solid-${k}`,
            transform: TRIAL_ORIGIN,
            radius: rodRadius,
            halfLength: halfRod,
            material: "steel",
          }],
        }],
        joints: [],
        sites: [
          { id: "bottom", on: { type: "link", id: "rod", frame: { position: { x: 0, y: -halfRod, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, surface: { type: "point" } },
          { id: "top", on: { type: "link", id: "rod", frame: { position: { x: 0, y: halfRod, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, surface: { type: "point" } },
        ],
      };
      rodBodies.push({
        ...placeBody(`rod-${k}`, rodRig, { place: { position: center, rotation } }, false),
        settles: true,
      });
    }

    const whole = spanOf(atMoment("begin"), atMoment("end"));
    const topSite = (k: number) => onBody(`rod-${(k + 2) % 3}`, "top");
    const statements: IAutoMovieStagingStatement[] = [
      momentAt("begin", 0),
      momentAt("end", 0.05),
      {
        type: "relation",
        id: "pin-b0",
        during: whole,
        meet: "frames",
        a: onBody("frame", "anchor"),
        b: onBody("rod-0", "bottom"),
        hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      },
      {
        type: "relation",
        id: "pin-b1",
        during: whole,
        meet: "frames",
        a: onBody("frame", "anchor"),
        b: onBody("rod-1", "bottom"),
        hold: { x: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      },
      {
        type: "relation",
        id: "pin-b2",
        during: whole,
        meet: "frames",
        a: onBody("frame", "anchor"),
        b: onBody("rod-2", "bottom"),
        hold: { x: { type: "open" }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      },
    ];
    for (let k = 0; k < 3; ++k) {
      const next = (k + 1) % 3;
      statements.push(
        {
          type: "influence",
          id: `tie-b-${k}`,
          when: whole,
          law: { type: "tie", a: onBody(`rod-${k}`, "bottom"), b: onBody(`rod-${next}`, "bottom"), length: ref.horizontalRest, stretch: cableStretch, damping: 0 },
        },
        {
          type: "influence",
          id: `tie-t-${k}`,
          when: whole,
          law: { type: "tie", a: topSite(k), b: topSite(next), length: ref.horizontalRest, stretch: cableStretch, damping: 0 },
        },
        {
          type: "influence",
          id: `tie-v-${k}`,
          when: whole,
          law: { type: "tie", a: onBody(`rod-${k}`, "bottom"), b: topSite(k), length: ref.verticalRest, stretch: cableStretch, damping: 0 },
        },
      );
    }

    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "free-rigid-snelson",
      gravity: ZERO,
      tolerance: { distance: 1e-4, angle: 0.05, time: 0.001 },
      end: atMoment("end"),
      bodies: rodBodies,
      statements,
    };
    withTimed(staging, (timed) => {
      const { from, to } = timed.staging.bodies[0]!;
      const life = { start: 0, end: 0.05 };
      const pieces: readonly IAutoMovieResolvedPieces[] = [{
        body: 0,
        interval: life,
        holder: -1,
        place: standCurve("place", [0, 0, 0], life),
        attitude: standCurve("attitude", [0, 0, 0, 1], life),
        coordinates: [],
        still: new Float64Array(0),
      }];
      const request: ILooseRequest = {
        members: [1, 2, 3].map((body) => ({ part: { body, link: null, loose: null }, from, to })),
        leaders: Int32Array.of(0),
        readers: new Int32Array(0),
        from,
        to,
      };
      const result = simulateLoose(timed, { pieces }, request, 0.05, null);
      assert.equal(
        result.success,
        true,
        result.success ? "" : JSON.stringify(result.errors.map(({ kind, reason }) => ({ kind, reason }))),
      );
      assert.equal(result.value.pieces.length, 3);

      const settledBottom: IAutoMovieVector3[] = [];
      const settledTop: IAutoMovieVector3[] = [ZERO, ZERO, ZERO];
      for (let k = 0; k < 3; ++k) {
        const piece = result.value.pieces.find(({ body }) => body === k + 1)!;
        const posBuf = new Float64Array(3);
        const rotBuf = new Float64Array(4);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(piece.place!, 0, "right", posBuf);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(piece.attitude!, 0, "right", rotBuf);
        const qNorm = Math.hypot(rotBuf[0]!, rotBuf[1]!, rotBuf[2]!, rotBuf[3]!);
        const q: IAutoMovieQuaternion = { x: rotBuf[0]! / qNorm, y: rotBuf[1]! / qNorm, z: rotBuf[2]! / qNorm, w: rotBuf[3]! / qNorm };
        const halfVec = AutoMovieGeometryQuaternion.rotateVector(q, { x: 0, y: halfRod, z: 0 });
        settledBottom.push({ x: posBuf[0]! - halfVec.x, y: posBuf[1]! - halfVec.y, z: posBuf[2]! - halfVec.z });
        settledTop[(k + 1) % 3] = { x: posBuf[0]! + halfVec.x, y: posBuf[1]! + halfVec.y, z: posBuf[2]! + halfVec.z };
      }
      for (let k = 0; k < 3; ++k) {
        assert.equal(
          AutoMovieGeometryTolerance.withinPosition(settledBottom[k]!, ref.bottom[k]!, shortestHolding),
          true,
          `free-rod bottom[${k}] exceeded 0.5% of shortest holding length ${shortestHolding}`,
        );
        assert.equal(
          AutoMovieGeometryTolerance.withinPosition(settledTop[k]!, ref.top[k]!, shortestHolding),
          true,
          `free-rod top[${k}] exceeded 0.5% of shortest holding length ${shortestHolding}`,
        );
      }
    });
  });
});
