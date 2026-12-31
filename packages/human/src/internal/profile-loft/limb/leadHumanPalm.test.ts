import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { F_AVERAGE_PARAMETERS } from "../../../executable/F_AVERAGE_PARAMETERS";
import { M_AVERAGE_PARAMETERS } from "../../../executable/M_AVERAGE_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { HUMAN_LIMB_DIRECTIONS } from "./HUMAN_LIMB_DIRECTIONS";
import { HUMAN_PALM_FORM } from "./HUMAN_PALM_FORM";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { leadHumanPalm } from "./leadHumanPalm";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { sketchHumanHand } from "./sketchHumanHand";

const GIRTHS: IHumanGirths = humanBodyAnatomyResolve(F_AVERAGE_PARAMETERS);
const BAND = { from: -0.12, to: 0.25 } as const;

/** Tube along one bone with two or more plain sections. */
function lay(
  stations: IHumanLimbForm.IStation[], reach: IHumanLimbForm.IReach, joints: AutoMovieVector3Tuple[],
): IHumanLimbTube {
  return prepareHumanLimbTube({ stations, swellings: {}, reach }, joints, [0, 0, 1], GIRTHS);
}

test("the palm lies on the skin of the arm at the wrist and is its own beyond the band", (): void => {
  const wrist: AutoMovieVector3Tuple = [0, -240, 0];
  const arm: IHumanLimbTube = lay([
    { place: 0.4, girth: { forearmCircumference: 1 }, ratio: 1.1, square: 0, side: 0, front: 0 },
    { place: 0.95, girth: { wristCircumference: 1 }, ratio: 1.5, square: 0, side: 0, front: 0 },
    { place: 1.12, girth: { wristCircumference: 1 }, ratio: 1.5, square: 0, side: 0, front: 0 },
  ], { from: 0.2, root: 0.2, to: 1.15, depth: 0 }, [[0, 0, 0], wrist]);
  // The bone of the palm leans, and its form asks for another section than the arm's.
  const own: IHumanLimbTube = lay([
    { place: -0.1, girth: { wristCircumference: 1.1 }, ratio: 1.2, square: 0, side: 0.1, front: 0 },
    { place: 0.6, girth: { handCircumference: 1 }, ratio: 1.8, square: 0, side: 0, front: 0 },
  ], { from: -0.12, root: -0.12, to: 1, depth: 0, band: BAND }, [wrist, [12, -310, 0]]);
  const palm: IHumanLimbTube = leadHumanPalm(own, arm);
  const missed = leadHumanPalm(own, { ...arm, placeOf: () => null });
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const contact = leadHumanPalm(own, { ...arm, placeOf: () => 1, over: () => 0 }, notes);
  const outside = leadHumanPalm(own, { ...arm, placeOf: () => 1, over: () => 1 }, notes);
  assert.deepEqual(contact.at(BAND.from, 0), own.at(BAND.from, 0));
  assert.deepEqual(outside.at(0, 0), own.at(0, 0));
  const empty: IAutoMovieConstructionDiagnostic[] = [];
  assert.deepEqual(notes, empty);
  for (const turn of [0, 90])
    assert.deepEqual(outside.at(BAND.from, turn), own.at(BAND.from, turn));
  assert.equal(notes.length, 1);
  assert.equal(notes[0]!.node, "palm");
  assert.match(notes[0]!.detail, /radial crossing/u);
  const away = (point: AutoMovieVector3Tuple): number => arm.over(point, arm.placeOf(point)!);
  for (let direction: number = 0; direction < 360; direction += 30) {
    const first: AutoMovieVector3Tuple = palm.at(BAND.from, direction);
    assert.ok(Math.abs(away(first)) < 0.01, `${direction}: ${away(first)}`);
    assert.ok(Math.abs(away(own.at(BAND.from, direction))) > 0.05, `${direction}: the two forms already agree`);
    // A hundredth of the bone farther on it is still there, so the two share their slope.
    const next: AutoMovieVector3Tuple = palm.at(BAND.from + 0.01, direction);
    assert.ok(Math.abs(away(next)) < 0.02, `${direction}: ${away(next)}`);
    assert.deepEqual(palm.at(BAND.to, direction), own.at(BAND.to, direction));
    const middle = (BAND.from + BAND.to) / 2;
    const skin = own.at(middle, direction);
    assert.deepEqual(missed.at(middle, direction), skin);
    assert.equal(missed.over(skin, middle), own.over(skin, middle));
    // The section centre has left the bone. Moving along a column must
    // still give the same contact and the signed distance travelled.
    const joined = palm.at(middle, direction);
    const { side, front } = own.frame(middle);
    const angle = direction * Math.PI / 180;
    const ray = AutoMovieGeometrySolidVector.combine([[Math.cos(angle), side], [Math.sin(angle), front]]);
    for (const step of [-1, 1]) {
      let touches = 0;
      const query = AutoMovieGeometrySolidVector.add(joined, AutoMovieGeometrySolidVector.scale(ray, step));
      const height = palm.over(query, middle, (contact) => {
        ++touches;
        assert.ok(humanApproximation.position(contact, joined, own.girdle));
      });
      assert.equal(touches, 1);
      assert.ok(humanApproximation.size(height, step), `${direction}: ${height} for ${step}`);
    }
    // Its reading of a point agrees with the skin that it draws.
    for (const place of [BAND.from, 0, 0.1, 0.2, 0.5]) {
      const point: AutoMovieVector3Tuple = palm.at(place, direction);
      assert.ok(Math.abs(palm.over(point, place)) < 0.25, `${place} ${direction}: ${palm.over(point, place)}`);
      const { out } = own.bearing(point, place);
      assert.ok(palm.over(AutoMovieGeometrySolidVector.add(point, out), place) > 0.5, `${place} ${direction}`);
    }
  }
  assert.equal(leadHumanPalm(arm, own), arm);
});

test("the first web rises beyond the thenar crest and retains its relief across the hand tape", () => {
  // Isolate the first web on a unit radius. Fitting a second tape would
  // let the underlying ellipse absorb part of a change in its relief.
  const { firstInterosseous, thenar } = HUMAN_PALM_FORM.swellings;
  assert.ok(firstInterosseous && thenar);
  const radii = HUMAN_PALM_FORM.stations.map(() => 1);
  const bare = shapeHumanLimb({ ...HUMAN_PALM_FORM, swellings: {} }, radii, {});
  const web = shapeHumanLimb(
    { ...HUMAN_PALM_FORM, swellings: { firstInterosseous } }, radii,
    { firstInterosseous: firstInterosseous.height },
  );
  const relief = (place: number): number =>
    web.radius(place, firstInterosseous.direction) - bare.radius(place, firstInterosseous.direction);
  assert.ok(relief(thenar.place) < relief(0.7));
  for (const place of [0.7, 0.874]) {
    const prior = 0.731 * Math.exp(-(((place - 0.458) / 0.53) ** 2));
    assert.ok(humanApproximation.size(relief(place), prior));
  }
});

test.each([
  ["f-average", F_AVERAGE_PARAMETERS],
  ["m-average", M_AVERAGE_PARAMETERS],
] as const)("the palm of %s turns through the wrist band before the thumb takes over", (_, params) => {
  const body = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const arm = prepareHumanBodyDrawing(body).arm(joints, []);
  const { palm } = sketchHumanHand(joints, body, [], {}, { fingers: {} }, arm);
  // In front view column 38 carries the outline through the wrist band.
  // Follow the fitted skin as the visible tangent moves onto the thumb.
  const turn = HUMAN_LIMB_DIRECTIONS[38]!;
  const side = [0.13, 0.16, 0.2].map((place) => palm.at(place, turn)[0]);
  assert.ok(side[0]! > side[1]! && side[1]! > side[2]!, side.join(", "));
});
