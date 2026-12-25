import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { linkFrame } from "../staging-reporting/linkFrame";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { movesOfLoose } from "./movesOfLoose";
import { placeBegun } from "./placeBegun";

const LIFE = { start: 0, end: 1 };
const BLOCK: IAutoMovieRig = createBlockRig({ id: "block", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 2, sites: [] });
const [SHAPE] = BLOCK.links;
const AXIS = { motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0, stiffness: 0, damping: 0, friction: 0 } as const;

/** Three blocks in a row, each 0.2 m beside the one before, on hinges about z. The last hinge is loose. */
const ROW: IAutoMovieRig = {
  ...BLOCK,
  links: ["first", "second", "third"].map((id) => ({ ...SHAPE!, id, solids: SHAPE!.solids.map((solid) => ({ ...solid, id: `${id}Solid` })) })),
  joints: [["first", "second"], ["second", "third"]].map(([parent, child]) => ({
    id: `${child}Hinge`, parent: parent!, child: child!, frame: { position: { x: 0.2, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, motion: { type: "axes", axes: [{ ...AXIS, id: "swing" }] },
  })),
  loose: [{ type: "joints", id: "tail", joints: ["thirdHinge"] }],
};

/** The movement of a body whose first hinge turns by 90 degrees in a second. Nobody knows its root. */
function turning(third: IAutoMovieStagedCurve | null): IAutoMovieResolvedPieces {
  return {
    body: 0, interval: LIFE, holder: -1, place: null, attitude: null, coordinates: [lineCurve("scalar", 0, 1, [0], [90]), third], still: new Float64Array(2),
  };
}

describe("The links of a loose body whose joints are led", (): void => {
  test("each moves against what carries it loose, wherever that is", (): void => {
    const staging = { ...TRIAL_SETTING, id: "row", end: atMoment("end"), bodies: [placeBody("row", ROW)], statements: [momentAt("begin", 0), momentAt("end", 1)] };
    withTimed(staging, (timed) => {
      const tell = (finding: { readonly reason: string }): void => assert.fail(finding.reason);
      const root = { part: { body: 0, link: null, loose: null } };
      const tail = { part: { body: 0, link: null, loose: 0 } };
      const props = { timed, pieces: [turning(null)], body: 0, interval: LIFE, tell };

      // With the loose hinge moved here too, its link carries itself.
      const both = movesOfLoose({ ...props, members: [root, tail] });
      assert.deepEqual(both.map((move) => move === null), [true, false, true]);
      const place: Float64Array = new Float64Array(3);
      const attitude: Float64Array = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(both[1]!.place, 1, "left", place);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(both[1]!.attitude, 1, "left", attitude);
      [0.2, 0, 0].forEach((expected, axis) => near(place[axis]!, expected, TRIAL_SETTING.tolerance.distance, `axis ${axis} of its place`));
      near(2 * Math.atan2(attitude[2]!, attitude[3]!), Math.PI / 2, 0.01, "its turn against the root");

      // Behind a loose hinge of a body that is led nothing else is loose.
      assert.deepEqual(movesOfLoose({ ...props, members: [tail] }), [null, null, null]);
    });
  });

  test("a place on one of them follows the loose root and the led joint", (): void => {
    const staging = { ...TRIAL_SETTING, id: "row", end: atMoment("end"), bodies: [placeBody("row", ROW)], statements: [momentAt("begin", 0), momentAt("end", 1)] };
    withTimed(staging, (timed) => {
      const state = { part: { body: 0, link: null, loose: null }, places: Float64Array.of(1, 2, 3, 0, 0, 0, 1), speeds: new Float64Array(6), rest: null, memory: new Float64Array(0) };
      const found = placeBegun(timed, [turning(null)], [state], 0.5)(linkFrame(0, 1));
      assert.ok(found);
      const { position, rotation } = found;
      [position.x, position.y, position.z].forEach((value, axis) => near(value, [1.2, 2, 3][axis]!, TRIAL_SETTING.tolerance.distance, `axis ${axis}`));
      near(2 * Math.atan2(rotation.z, rotation.w), Math.PI / 4, 1e-9, "its turn");
    });
  });
});
