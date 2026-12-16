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

import { humanConicSectionBilateral } from "../../conic/conic-section/humanConicSectionBilateral";
import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";
import { humanSegmentFrameWorld } from "../../kinematics/segment-frame/humanSegmentFrameWorld";
import type { IHumanNeutralAssembly } from "./IHumanNeutralAssembly";
import type { IHumanPlacingTable } from "./IHumanPlacingTable";
import { placeHumanAssembly } from "./placeHumanAssembly";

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
