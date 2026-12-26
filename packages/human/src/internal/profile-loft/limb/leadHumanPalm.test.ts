import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { F_AVERAGE_PARAMETERS } from "../../../executable/F_AVERAGE_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { leadHumanPalm } from "./leadHumanPalm";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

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
  const away = (point: AutoMovieVector3Tuple): number => arm.over(point, arm.placeOf(point)!);
  for (let direction: number = 0; direction < 360; direction += 30) {
    const first: AutoMovieVector3Tuple = palm.at(BAND.from, direction);
    assert.ok(Math.abs(away(first)) < 0.01, `${direction}: ${away(first)}`);
    assert.ok(Math.abs(away(own.at(BAND.from, direction))) > 0.05, `${direction}: the two forms already agree`);
    // A hundredth of the bone farther on it is still there, so the two share their slope.
    const next: AutoMovieVector3Tuple = palm.at(BAND.from + 0.01, direction);
    assert.ok(Math.abs(away(next)) < 0.02, `${direction}: ${away(next)}`);
    assert.deepEqual(palm.at(BAND.to, direction), own.at(BAND.to, direction));
    // Its reading of a point agrees with the skin that it draws.
    for (const place of [BAND.from, 0, 0.1, 0.2, 0.5]) {
      const point: AutoMovieVector3Tuple = palm.at(place, direction);
      assert.ok(Math.abs(palm.over(point, place)) < 0.25, `${place} ${direction}: ${palm.over(point, place)}`);
      const { out } = own.bearing(point, place);
      assert.ok(palm.over(V.add(point, out), place) > 0.5, `${place} ${direction}`);
    }
  }
  assert.equal(leadHumanPalm(arm, own), arm);
});
