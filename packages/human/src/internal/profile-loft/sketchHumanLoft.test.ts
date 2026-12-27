import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CAST } from "../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import { drawHumanFace } from "./face/drawHumanFace";
import { reflectHumanJoints } from "./reflectHumanJoints";
import { selectHumanLimbs } from "./limb/selectHumanLimbs";
import { floorHumanChin } from "./face/floorHumanChin";
import { layHumanTrunk } from "./limb/layHumanTrunk";
import { prepareHumanBodyDrawing } from "./limb/prepareHumanBodyDrawing";

/** The mesh of a skin lands to a hundredth of its detail, so a loft that is off by less does not show in it. */
const HIDDEN: number = 0.01;

const PEOPLE: readonly (readonly [string, IAutoMovieHumanParameters])[] = [
  ["averageWoman", HUMAN_TEST_PEOPLE.averageWoman.params],
  ["heavyMan", HUMAN_TEST_PEOPLE.heavyMan.params],
  ["eli", HUMAN_CAST.eli!.parameters],
];

test.each(PEOPLE)("the head and the trunk of %s keep their skin however finely it is sampled", (_, params): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const identity = humanHeadAnatomyResolve(params, body);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const laid = layHumanTrunk(joints, body, notes, undefined, floorHumanChin(joints.leftEye!, body, identity));
  const face = drawHumanFace(joints, body, identity, laid.neck, notes);
  const draw = prepareHumanBodyDrawing(body);
  const head = draw.head(laid.tube, face.sketches.head!);
  // The leg sets the clearance of the floor even though its rows are not sampled here.
  const mirror = reflectHumanJoints(joints);
  const trunk = draw.torso(laid, draw.leg(laid, joints, notes),
        mirror && selectHumanLimbs(joints, mirror, false).leg ? draw.leg(laid, mirror, notes) : undefined);
  assert.ok(head && trunk);
  const off = Object.entries({ head, trunk }).map(([name, sketch]) => ({ name, ...compare(sketch) }))
    .filter(({ share }) => share > HIDDEN);
  assert.deepEqual(off, []);
});

/** Farthest that readings at a sketch's own detail and at a quarter of it differ beside the skin, as a share of the detail. */
function compare(sketch: IHumanSkinSketch): { share: number; at: AutoMovieVector3Tuple } {
  const { rows, detail } = sketch;
  assert.ok(detail > 0 && detail < Infinity);
  let compared: number = 0;
  const [own, fine] = [detail, detail / 4].map((of) => AutoMovieGeometryLoftAssembly.prepareDistance({ ...sketch, detail: of }));
  let [share, at]: [number, AutoMovieVector3Tuple] = [0, [0, 0, 0]];
  // The middle between four sketch points, and places a third of the way to the next ones, lie farthest from the samples.
  for (let r: number = 1; r < rows.length; ++r)
    for (let j: number = r % 3; j < rows[r]!.length; j += 3)
      for (const [along, round] of [[1 / 2, 1 / 2], [1 / 3, 0], [0, 1 / 3]] as const) {
        const next: number = (j + 1) % rows[r]!.length;
        const place = [0, 1, 2].map((a) =>
          (1 - along) * ((1 - round) * rows[r - 1]![j]![a]! + round * rows[r - 1]![next]![a]!) +
          along * ((1 - round) * rows[r]![j]![a]! + round * rows[r]![next]![a]!)) as AutoMovieVector3Tuple;
        const miss: number = Math.abs(own!(place) - fine!(place)) / detail;
        assert.ok(miss >= 0 && miss < Infinity, `distance at row ${r}, point ${j}`);
        ++compared;
        if (miss > share) [share, at] = [miss, place];
      }
  assert.ok(compared > 0);
  return { share, at };
}
