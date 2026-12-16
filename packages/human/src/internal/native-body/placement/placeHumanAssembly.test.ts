import { nclose, throwsError, vclose } from "@automovie/config";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { constructHumanSkinArchiveInputs } from "../../../executable/constructHumanSkinArchiveInputs";
import { createHumanConstructionPhaseTimer } from "../../construction-cache/createHumanConstructionPhaseTimer";
import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import type { IHumanConstructionLeaves } from "../body-construction/IHumanConstructionLeaves";
import { prepareHumanConstructionLeaves } from "../body-construction/prepareHumanConstructionLeaves";
import type { IHumanAssemblyProvider } from "./IHumanAssemblyProvider";
import { prepareHumanAssemblyProvider } from "./prepareHumanAssemblyProvider";
import { humanConicSectionBilateral } from "../../conic/conic-section/humanConicSectionBilateral";
import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";
import { humanSegmentFrameWorld } from "../../kinematics/segment-frame/humanSegmentFrameWorld";
import { createSyntheticHumanConstructionParams } from "../../test/skin-rig/createSyntheticHumanConstructionParams";
import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import type { IHumanAssemblySource } from "./IHumanAssemblySource";
import type { IHumanBodyAssembly } from "./IHumanBodyAssembly";
import type { IHumanNeutralAssembly } from "./IHumanNeutralAssembly";
import type { IHumanPlacingTable } from "./IHumanPlacingTable";
import { placeHumanAssembly } from "./placeHumanAssembly";
import { prepareHumanAssembly } from "./prepareHumanAssembly";

function vector([x, y, z]: AutoMovieVector3Tuple): IAutoMovieVector3 {
  return { x, y, z };
}

/** Rigid 20 mm elliptical shafts on a fixed base and a movable joint. */
function source(): IHumanNeutralAssembly {
  const chain: IAutoMovieHumanSegmentJoint[] = [
    {
      name: "base",
      parent: null,
      rotation: HUMAN_SEGMENT_FRAME_IDENTITY,
      offset: [0, 0, 0],
    },
    {
      name: "mobile",
      parent: "base",
      rotation: HUMAN_SEGMENT_FRAME_IDENTITY,
      offset: [10, 30, -2],
    },
  ];
  const paths: Record<string, string[]> = {};
  const directions: Record<string, IHumanPlacingTable["directions"][string]> = {};
  function shaft(
    name: string,
    mobile: boolean = false,
  ): IAutoMovieHumanConicLoft.IFamily {
    paths[name] = mobile ? ["pivot", "tip"] : ["start", "end"];
    directions[name + ".up"] = {
      frame: mobile ? "mobile" : "base",
      local: [0, 1, 0],
    };
    const w: number = Math.SQRT2 - 1;
    return {
      name,
      centres: mobile
        ? [[10, 30, -2], [30, 30, -2]]
        : [[0, 0, 0], [20, 0, 0]],
      halves: [],
      up: [0, 1, 0],
      knots: [0, 10, 20],
      layout: humanConicSectionBilateral(0),
      values: [
        [4, 4, 4],
        [0, 0, 0],
        [3, 3, 3],
        [-4, -4, -4],
        [w, w, w],
        [w, w, w],
      ],
    };
  }
  const loop: IAutoMovieConstructionPortLoop = {
    centre: { station: 0.01, phase: 0 },
    semi: { stationMetres: 0.001, phaseRadians: 0.1 },
    sense: 1,
  };
  return {
    table: {
      chain,
      points: {
        start: { frame: "base", local: [0, 0, 0] },
        end: { frame: "base", local: [20, 0, 0] },
        pivot: { frame: "mobile", local: [0, 0, 0] },
        tip: { frame: "mobile", local: [20, 0, 0] },
      },
      paths,
      directions,
    },
    reference: humanSegmentFrameWorld(chain, (): undefined => undefined),
    body: {
      trunk: shaft("column"),
      arm: shaft("lever", true),
      hand: shaft("palm", true),
      leg: shaft("support"),
      breast: shaft("wall"),
      ear: shaft("outer"),
      nose: shaft("face"),
    },
    digits: [{ family: shaft("ray", true), limb: "arm", knuckle: true }],
    nostril: shaft("cut"),
    roots: { arm: [loop, loop], breast: [loop, loop], ear: [loop, loop], nose: loop },
    crotchProfile: { knots: [{ alongM: 0.01, depthM: 0.002 }], corner: 1 },
  };
}

function turn(name: string): AutoMovieMatrix3Tuple | undefined {
  return name === "mobile" ? [[0, -1, 0], [1, 0, 0], [0, 0, 1]] : undefined;
}

/** A vertical trunk with a 1 mm lateral offset from the horizontal shafts. */
function assemblySource(): IHumanAssemblySource {
  const input: IHumanNeutralAssembly = source();
  const w: number = Math.SQRT2 - 1;
  const chain: IAutoMovieHumanSegmentJoint[] = [
    ...input.table.chain,
    ...["pelvis", "thorax"].map(
      (name: string): IAutoMovieHumanSegmentJoint => ({
        name,
        parent: "base",
        rotation: HUMAN_SEGMENT_FRAME_IDENTITY,
        offset: [0, 0, 0],
      }),
    ),
  ];
  return {
    reference: {
      ...input,
      table: {
        chain,
        paths: { ...input.table.paths, column: ["bottom", "top"] },
        directions: {
          ...input.table.directions,
          "column.up": { frame: "base", local: [1, 0, 0] },
        },
        points: {
          ...input.table.points,
          bottom: { frame: "base", local: [0, -10, -1] },
          top: { frame: "base", local: [0, 10, -1] },
          armpit: { frame: "base", local: [0, 10, 19] },
        },
      },
      reference: humanSegmentFrameWorld(chain, (): undefined => undefined),
      body: {
        ...input.body,
        trunk: {
          ...input.body.trunk,
          centres: [[0, -10, -1], [0, 10, -1]],
          up: [1, 0, 0],
        },
        // A limb has a full ring. Its twin reverses the phase order.
        arm: {
          ...input.body.arm,
          knots: [2, 10, 20],
          layout: {
            mirror: false,
            anchors: [
              { kind: "u", mid: false, guide: true },
              { kind: "v", mid: false, guide: true },
              { kind: "u", mid: false, guide: true },
              { kind: "v", mid: false, guide: true },
            ],
          },
          values: [4, 0, 0, 3, -4, 0, 0, -3, w, w, w, w].map(
            (value: number): number[] => [value, value, value],
          ),
        },
      },
    },
    armRoot: { station: 1, bury: 1, reach: [1, 1, 1, 1] },
    armRailsMm: [[1, 4, 4, 2], [1, 2, 4, 4]],
    noseRailsMm: [2, 2, 2, 2],
  };
}

test("reject a different assembly before allocating construction work", (): void => {
  const input: IHumanAssemblySource = assemblySource();
  const params: IHumanBodyConstructionParams = createSyntheticHumanConstructionParams();
  function provider(source: IHumanAssemblySource, kneeStationMm: number = 10): IHumanAssemblyProvider {
    return prepareHumanAssemblyProvider(source, { armEndMm: 20, kneeStationMm }, params);
  }
  const specimenDigest: string = provider(input).sourceDigest();
  assert.equal(provider(assemblySource()).sourceDigest(), specimenDigest);
  const moved: IHumanNeutralAssembly = {
    ...input.reference,
    reference: humanSegmentFrameWorld(input.reference.table.chain, turn),
  };
  for (const changed of [
    provider({ ...input, reference: moved }),
    provider({ ...input, armRailsMm: [[1, 4, 4, 3], [1, 2, 4, 4]] }),
    provider({ ...input, noseRailsMm: [2, 2, 2, 3] }),
    provider(input, 11),
  ]) {
    const phases: string[] = [];
    assert.throws(() => constructHumanSkinArchiveInputs(
      changed,
      { revision: "shaft", specimenDigest, construction: params, chord: 0.001, piecesChord: 0.001 },
      { phase: (name: string): void => { phases.push(name); } },
    ), /different identities/);
    assert.deepEqual(phases, []);
  }
});

test("realize a single shaft with the supplied placement, stations and oral registration", (): void => {
  const input: IHumanAssemblySource = assemblySource();
  const params: IHumanBodyConstructionParams = createSyntheticHumanConstructionParams();
  const face: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
  const phases: string[] = [];
  const provider: IHumanAssemblyProvider = {
    ...prepareHumanAssemblyProvider(
      input,
      { armEndMm: 20, kneeStationMm: 10 },
      createSyntheticHumanConstructionParams(),
    ),
    construct(
      ...[topology, placed, layer, shoulder, construction, profile, overrides, aperture, cache, head]:
        Parameters<IHumanAssemblyProvider["construct"]>
    ): ReturnType<IHumanAssemblyProvider["construct"]> {
      assert.equal(topology.noseRailsMm, input.noseRailsMm);
      assert.equal(placed.crotchProfile, params.crotch.profile);
      assert.equal(construction, params);
      assert.equal(shoulder, undefined);
      assert.equal(aperture, false);
      assert.equal(head, true);
      assert.deepEqual(overrides, new Set(["column"]));
      const leaves: IHumanConstructionLeaves = prepareHumanConstructionLeaves(
        placed, construction.sampling, layer, createHumanConstructionPhaseTimer(profile),
        profile, overrides, cache,
      );
      return {
        root: leaves.leaf(placed.body.trunk),
        sources: leaves.sources,
        lofts: leaves.lofts,
        fills: [],
        mouth: { mouth: face.mouth },
      };
    },
    mouthPieces(
      ...[mouth, oral, , lod]: Parameters<IHumanAssemblyProvider["mouthPieces"]>
    ): ReturnType<IHumanAssemblyProvider["mouthPieces"]> {
      assert.equal(mouth, face.mouth);
      assert.equal(oral, params.head.mouth);
      assert.equal(lod?.chords?.get("palate"), 0.001);
      phases.push("oral");
      return [];
    },
    faceLandmarks(
      ...[mouth, placed]: Parameters<IHumanAssemblyProvider["faceLandmarks"]>
    ): ReturnType<IHumanAssemblyProvider["faceLandmarks"]> {
      assert.equal(mouth, face.mouth);
      return { ...face.faceLandmarks, tragion: placed.point("tip") };
    },
  };
  const result: ReturnType<typeof constructHumanSkinArchiveInputs> = constructHumanSkinArchiveInputs(
    provider,
    {
      revision: "shaft",
      specimenDigest: provider.sourceDigest(),
      construction: params,
      chord: 0.001,
      piecesChord: 0.001,
      grid: { column: { phases: 12 } },
      mouthLod: { chord: 0.002, chords: { palate: 0.001 } },
    },
    { phase: (name: string): void => { phases.push(name); } },
  );
  assert.deepEqual(phases, ["construction", "realization", "pieces", "oral"]);
  assert.ok(result.mesh.indices.length > 0);
  assert.equal(result.options.mouth, face.mouth);
  assert.ok(vclose(vector(result.options.faceLandmarks.tragion), { x: 30, y: 30, z: -2 }, 0));
});

test("share the buried arm while keeping exposed stations and per-call seam profiles", (): void => {
  const input: IHumanAssemblySource = assemblySource();
  const assembly: IHumanBodyAssembly = prepareHumanAssembly(input);
  const params: IHumanBodyConstructionParams = createSyntheticHumanConstructionParams();
  const rest: ReturnType<typeof placeHumanAssembly> = assembly.assemble(params);
  const moved: ReturnType<typeof placeHumanAssembly> = assembly.assemble(
    { ...params, crotch: { ...params.crotch, profile: input.reference.crotchProfile } },
    turn,
  );
  assert.equal(rest.reference("lever"), moved.reference("lever"));
  assert.ok(nclose(rest.reference("lever").knots[0]!, 1, 0));
  assert.ok(nclose(rest.reference("lever").knots[1]!, 2, 0));
  assert.ok(nclose(input.reference.body.arm.knots[0]!, 2, 0));
  assert.equal(rest.roots, input.reference.roots);
  assert.equal(rest.crotchProfile, params.crotch.profile);
  assert.equal(moved.crotchProfile, input.reference.crotchProfile);
  assert.ok(vclose(vector(moved.point("tip")), { x: 10, y: 50, z: -2 }, 8 * 50 * Number.EPSILON));
});

test("project a circular chest outline onto the supplied trunk and reflect its phase", (): void => {
  const input: IHumanAssemblySource = assemblySource();
  const params: IHumanBodyConstructionParams = createSyntheticHumanConstructionParams();
  const placed: ReturnType<typeof placeHumanAssembly> = prepareHumanAssembly(input).assemble(
    {
      ...params,
      bands: { ...params.bands, railMm: { arm: 4, breast: 3, leg: 4 } },
      legacyPorts: { ...params.legacyPorts, breastChestMm: [3, 3, 3, 3] },
    },
    (): undefined => undefined,
  );
  const roots: IHumanNeutralAssembly["roots"] = placed.roots;
  assert.equal(placed.roots, roots);
  assert.notEqual(roots, input.reference.roots);
  // At x = 3 mm, z relative to the axis spans [-2, 4] mm. The top
  // and bottom of the circle are at stations 13 and 7 mm respectively.
  const phase: number = (Math.atan2(4, 3) + Math.atan2(-2, 3)) / 2;
  const eps: number = 128 * Number.EPSILON;
  for (const [index, loop] of roots.breast.entries()) {
    const sense: number = index === 0 ? 1 : -1;
    assert.equal(loop.sense, sense);
    assert.ok(nclose(loop.centre.phase, sense * phase, eps));
    assert.ok(nclose(loop.centre.station, 0.01, eps));
    assert.ok(nclose(loop.semi.stationMetres, 0.003, eps));
  }
  assert.ok(nclose(roots.ear[0].centre.station, 0.01, eps));
  assert.equal(roots.nose.shape?.length, params.bands.noseColumns);
});

test("refuse a rail with zero reach behind the landing only when fitting ports", (): void => {
  const input: IHumanAssemblySource = assemblySource();
  const params: IHumanBodyConstructionParams = createSyntheticHumanConstructionParams();
  const landing: number = params.bands.railMm.arm;
  const placed: ReturnType<typeof placeHumanAssembly> = prepareHumanAssembly({
    ...input,
    armRailsMm: [[landing, landing, landing, landing], input.armRailsMm[1]],
  }).assemble(params, turn);
  assert.ok(throwsError(
    () => placed.roots,
    "The arm rail must start between the exposed root and its landing",
  ));
});

test("rotate shafts and digit about their shared pivot, refitting ports only once on demand", (): void => {
  const input: IHumanNeutralAssembly = source();
  let fits: number = 0;
  const moved: ReturnType<typeof placeHumanAssembly> = placeHumanAssembly(
    input,
    turn,
    undefined,
    undefined,
    (placed: ReturnType<typeof placeHumanAssembly>): IHumanNeutralAssembly["roots"] => {
      ++fits;
      return {
        ...input.roots,
        nose: {
          ...input.roots.nose,
          centre: { station: placed.point("tip")[1] / 1000, phase: 0 },
        },
      };
    },
  );
  // A quarter-turn sends local +X to +Y and +Y to -X. Allow the
  // accumulated roundoff of two rigid products at the 50 mm scale.
  const eps: number = 8 * 50 * Number.EPSILON;
  for (const shaft of [moved.body.arm, moved.body.hand, moved.digits[0]!.family]) {
    assert.ok(vclose(vector(shaft.centres[1]!), { x: 10, y: 50, z: -2 }, eps));
    assert.ok(vclose(vector(shaft.up), { x: -1, y: 0, z: 0 }, eps));
  }
  assert.ok(vclose(vector(moved.direction("lever.up")), { x: -1, y: 0, z: 0 }, eps));
  assert.ok(vclose(vector(moved.nostril.centres[1]!), { x: 20, y: 0, z: 0 }, eps));
  assert.equal(moved.reference("lever"), input.body.arm);
  assert.equal(fits, 0);
  assert.ok(nclose(moved.roots.nose.centre.station, 0.05, eps / 1000));
  assert.equal(moved.roots.ear, input.roots.ear);
  assert.equal(fits, 1);
  const rest: ReturnType<typeof placeHumanAssembly> = placeHumanAssembly(input);
  assert.equal(rest.frames, input.reference);
  assert.equal(rest.roots, input.roots);
  assert.ok(vclose(vector(rest.point("tip")), { x: 30, y: 30, z: -2 }, eps));
});

test("length and local landmark edits change world points independently of material stations", (): void => {
  const input: IHumanNeutralAssembly = source();
  const placed: ReturnType<typeof placeHumanAssembly> = placeHumanAssembly(
    input,
    undefined,
    [input.table.chain[0]!, { ...input.table.chain[1]!, offset: [13, 31, -5] }],
    (name: string): AutoMovieVector3Tuple =>
      name === "tip" ? [26, 0, 0] : input.table.points[name]!.local,
  );
  // Two translations in mm, with coordinates smaller than 40 mm.
  const eps: number = 4 * 40 * Number.EPSILON;
  assert.ok(vclose(vector(placed.body.arm.centres[1]!), { x: 39, y: 31, z: -5 }, eps));
  assert.ok(vclose(vector(placed.point("end")), { x: 20, y: 0, z: 0 }, eps));
  assert.ok(nclose(placed.station("lever", 20), 20, eps));
  assert.ok(nclose(placed.station("ray", 8, 12), 12, eps));
  assert.equal(placed.reference("cut"), input.nostril);
  assert.equal(placed.reference("ray"), input.digits[0]!.family);
});

test("refuse ambiguous ownership, foreign topology and uncomposed pose and material maps", (): void => {
  const input: IHumanNeutralAssembly = source();
  assert.ok(throwsError(
    () => placeHumanAssembly({ ...input, nostril: input.body.arm }),
    "duplicate family lever",
  ));
  assert.ok(throwsError(
    () => placeHumanAssembly(input, undefined, input.table.chain.slice(0, 1)),
    "missing mobile",
  ));
  assert.ok(throwsError(
    () => placeHumanAssembly(input, turn, undefined, (): AutoMovieVector3Tuple => [0, 0, 0]),
    "segment lengths",
  ));
});
