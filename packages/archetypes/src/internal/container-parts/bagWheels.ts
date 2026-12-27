import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import type { IBagPartBuild } from "./IBagPartBuild";

type Measure = IObjectPart.Measure;

/** Two wheels on the floor behind a case, each on a pin between the arms of its fork. */
export function bagWheels(
  { size, build: { fork } }: IBagPartBuild,
  { diameter, width }: AutoMovieArchetypeBag.IWheels,
): Required<Pick<IObjectPart, "pieces" | "moves" | "sites">> {
  const radius: number = diameter / 2;
  const back: Measure = scaled<string>(-0.5, size.depth);
  const z: Measure = difference<string>(back, fork.stand * radius);
  const pieces: Record<string, IObjectPart.IPiece> = {};
  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {};
  const station = (at: number, share: number) => ({
    y: (at - 0.5) * width,
    radius: share * radius,
    bore: fork.bore * radius,
  });
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const x: Measure = scaled<string>(
      sign,
      difference<string>(scaled<string>(0.5, size.width), width),
    );
    const name = `${side}Wheel`;
    const axle: Required<Pick<IObjectPart.IPlaced, "at" | "turn">> = {
      at: [x, radius, z],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    };
    moves[name] = { type: "hinge", ...axle, range: "endless" };
    pieces[`${name}Tyre`] = turnedPiece(
      [
        station(0, fork.shoulder),
        station(fork.chamfer, 1),
        station(1 - fork.chamfer, 1),
        station(1, fork.shoulder),
      ],
      { ...axle, matter: "rubber", on: name },
    );
    pieces[`${name}Pin`] = rodPiece(
      fork.pin * radius,
      2 * (fork.gap + fork.arm) * width,
      { ...axle, matter: "steel" },
    );
    for (const [end, out] of [["Inner", -sign], ["Outer", sign]] as const)
      pieces[`${name}${end}Arm`] = boxPiece(
        [fork.arm * width, fork.height * radius, fork.length * radius],
        {
          matter: "plastic",
          at: [
            sum<string>(x, out * (fork.gap + 0.5 * fork.arm) * width),
            radius,
            difference<string>(back, 0.5 * fork.length * radius),
          ],
        },
      );
    sites[name] = {
      ...axle,
      on: name,
      surface: { type: "round", radius, thickness: width },
      matter: "rubber",
    };
  }
  return { pieces, moves, sites };
}
