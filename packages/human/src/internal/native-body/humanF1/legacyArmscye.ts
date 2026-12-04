import { AutoMovieEngineLoftPoint, AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieConstructionPortLoop, IAutoMovieHumanConicLoft, IAutoMovieHumanF1, IAutoMovieViewLoft } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanF1RootRails } from "../../../generation/AutoMovieHumanF1RootRails";
import { AutoMovieHumanF1Arm } from "../../arm/AutoMovieHumanF1Arm";

import { BODY } from "./BODY";
import { assemble } from "./assemble";
import { RAIL_MM } from "./RAIL_MM";
import { SHOULDER_COLUMNS } from "./SHOULDER_COLUMNS";
import type { IChart } from "./IChart";
import { trunkChart } from "./trunkChart";
import { ARMSCYE_MARGIN_MM } from "./ARMSCYE_MARGIN_MM";
import { ARMPIT_DROP_MM } from "./ARMPIT_DROP_MM";
import { ARMPIT_ROUND_MM } from "./ARMPIT_ROUND_MM";
import { ARMPIT_SINK_MM } from "./ARMPIT_SINK_MM";
import { around } from "./around";

/**
 * Original non-native pose producer; no supplied native field falls back
 * through this path.
 */
export function legacyArmscye(
  side: 1 | -1,
  placed: IAutoMovieHumanF1.IAssembly = assemble(),
): IAutoMovieConstructionPortLoop {
  const family: IAutoMovieHumanConicLoft.IFamily =
    side > 0
      ? placed.body.arm
      : AutoMovieHumanConicLoft.mirror(
          placed.body.arm,
          placed.body.arm.name + ".mirror",
        );
  // Stations past the arm's first knot as the stored arm dates them, carried to the pose: the first sections lie in the shoulder's turn.
  function past(mm: number): number {
    return placed.station(BODY.arm.name, AutoMovieHumanF1Arm.knots[0]! + mm);
  }
  const chart: (p: readonly number[]) => IChart = trunkChart(placed);
  const armpit: IChart = chart(placed.point("armpit"));

  // The arm's ring at its rail curve (`AutoMovieHumanF1RootRails.forArm`), read from a loft of its first stations alone.
  const along: (psi: number) => number =
    AutoMovieEngineNaturalSpline.periodic(
      AutoMovieHumanF1RootRails.forArm(side).map(past),
    );
  const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
    { ...family, tips: undefined, reliefs: undefined },
    [
      past(0),
      past(Math.min(...AutoMovieHumanF1RootRails.arm) / 2),
      past(RAIL_MM.arm),
      past(2 * RAIL_MM.arm),
      past(4 * RAIL_MM.arm),
    ],
  );
  if (loft.chain === null)
    throw new Error("the arm's first stations do not loft");
  const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
  const behind: (psi: number) => number =
    AutoMovieEngineNaturalSpline.periodic(
      AutoMovieHumanF1RootRails.forArm(side).map(
        (mm: number): number =>
          (RAIL_MM.arm - mm) /
          (RAIL_MM.arm - Math.min(...AutoMovieHumanF1RootRails.arm)),
      ),
    );
  const outline: [number, number][] = Array.from(
    { length: 4 * SHOULDER_COLUMNS },
    (_: unknown, j: number): [number, number] => {
      const psi: number = (2 * Math.PI * j) / (4 * SHOULDER_COLUMNS);
      const p: IChart = chart(
        AutoMovieEngineLoftPoint.point(chain, along(psi), psi),
      );
      // The floor under the crease, met by a smooth maximum: held by a plain one, the loop ran level along the floor and turned up at a
      // corner at each end, and the band stood a box-shaped notch at the back of the armpit. Behind the crease, where the rail comes up to
      // the arm's first section, the floor sinks by the same share, so the loop follows the ring there.
      const floor: number =
        armpit.station -
        ARMPIT_DROP_MM -
        ARMPIT_SINK_MM * Math.max(0, Math.min(1, behind(psi)));
      return [
        (p.station + floor + Math.hypot(p.station - floor, ARMPIT_ROUND_MM)) /
          2,
        Math.atan2(p.v, p.u),
      ];
    },
  );
  // The margin's phase is taken at the armpit's side distance from the trunk's path.
  return around(outline, SHOULDER_COLUMNS, ARMSCYE_MARGIN_MM, armpit.v, side);
}
