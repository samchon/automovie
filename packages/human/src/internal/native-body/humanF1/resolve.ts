import type { IAutoMovieHumanConicLoft, IAutoMovieHumanF1, IAutoMovieHumanF1Placement, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanF1Nostril } from "../../head/AutoMovieHumanF1Nostril";
import { AutoMovieHumanF1RootControls } from "../../root-attachment/AutoMovieHumanF1RootControls";
import { admitHumanChainTopology } from "../../body-surface/admitHumanChainTopology";

import { BODY } from "./BODY";
import { DIGITS } from "./DIGITS";
import { CROTCH } from "./CROTCH";
import { legacyArmscye } from "./legacyArmscye";
import { legacyMammary } from "./legacyMammary";
import { legacyNostril } from "./legacyNostril";
import { auricular } from "./auricular";

/**
 * Same frame/source composer; legacy compatibility and native prior stages
 * resolve roots separately.
 *
 * `locals` gives a person's coordinates of the stored datums in their
 * segments' frames (`AutoMovieHumanF1Centres.local`): with it every path
 * centre and datum is read at the person, and each family keeps its stations
 * as the reference's material coordinate (`AutoMovieHumanConicPose.repose`,
 * `"material"`). A posed person is refused: the pose map and the material map
 * are not composed yet.
 */
export function resolve(
  pose: IAutoMovieHumanF1Placement.IPose | undefined,
  chain: readonly IAutoMovieHumanSegmentJoint[] | undefined,
  legacy: boolean,
  locals?: IAutoMovieHumanF1Placement.ILocals,
): IAutoMovieHumanF1.IAssembly {
  if (pose !== undefined && locals !== undefined)
    throw new Error(
      "assemble: a person's segment lengths are not carried through a pose yet",
    );
  const frames: IAutoMovieHumanF1Placement.IFrames =
    AutoMovieHumanF1Placement.frames(
      pose,
      admitHumanChainTopology(
        AutoMovieHumanF1Placing.CHAIN,
        chain ?? AutoMovieHumanF1Placing.CHAIN,
      ),
    );
  const maps: Map<string, ((station: number) => number) | null> = new Map();
  const references: Map<string, IAutoMovieHumanConicLoft.IFamily> = new Map();
  function place(
    family: IAutoMovieHumanConicLoft.IFamily,
  ): IAutoMovieHumanConicLoft.IFamily {
    const posed: {
      family: IAutoMovieHumanConicLoft.IFamily;
      station: ((station: number) => number) | null;
    } = AutoMovieHumanF1Placement.repose(family, frames, locals);
    references.set(family.name, family);
    maps.set(family.name, posed.station);
    return posed.family;
  }
  const body: typeof BODY = {
    trunk: place(BODY.trunk),
    arm: place(BODY.arm),
    hand: place(BODY.hand),
    leg: place(BODY.leg),
    ear: place(BODY.ear),
    nose: place(BODY.nose),
    breast: place(BODY.breast),
  };
  const digits: IAutoMovieHumanF1.IDigit[] = DIGITS.map(
    (digit: IAutoMovieHumanF1.IDigit): IAutoMovieHumanF1.IDigit => ({
      ...digit,
      family: place(digit.family),
    }),
  );
  const nostril: IAutoMovieHumanConicLoft.IFamily = place(
    AutoMovieHumanF1Nostril,
  );
  const assembled: IAutoMovieHumanF1.IAssembly = {
    crotchProfile: CROTCH,
    frames,
    roots: AutoMovieHumanF1RootControls,
    body,
    digits,
    nostril,
    families: [
      ...Object.values(body),
      ...digits.map(
        (digit: IAutoMovieHumanF1.IDigit): IAutoMovieHumanConicLoft.IFamily =>
          digit.family,
      ),
      nostril,
    ],
    reference: (name: string): IAutoMovieHumanConicLoft.IFamily => {
      const family: IAutoMovieHumanConicLoft.IFamily | undefined =
        references.get(name);
      if (family === undefined)
        throw new Error("assemble: no reference family " + name);
      return family;
    },
    station: (family: string, from: number, length?: number): number => {
      const map: ((station: number) => number) | null | undefined =
        maps.get(family);
      if (map === undefined) throw new Error("assemble: no family " + family);
      return length === undefined
        ? map === null
          ? from
          : map(from)
        : map === null
          ? length
          : map(from + length) - map(from);
    },
    point: (name: string): [number, number, number] =>
      AutoMovieHumanF1Placement.point(name, frames, locals),
    direction: (name: string): [number, number, number] =>
      AutoMovieHumanF1Placement.direction(name, frames),
  };
  if (legacy && (pose !== undefined || chain !== undefined)) {
    let roots: IAutoMovieHumanF1.IAssembly["roots"] | undefined;

    // Frame-only assembly consumers do not request or build root geometry.
    Object.defineProperty(assembled, "roots", {
      enumerable: true,
      configurable: true,
      get: (): IAutoMovieHumanF1.IAssembly["roots"] => {
        roots ??= {
          arm: [legacyArmscye(1, assembled), legacyArmscye(-1, assembled)],
          breast: [legacyMammary(1, assembled), legacyMammary(-1, assembled)],
          nose: legacyNostril(assembled),
          ear: auricular(assembled),
        };
        return roots;
      },
      set: (value: IAutoMovieHumanF1.IAssembly["roots"]): void => {
        roots = value;
      },
    });
  }
  return assembled;
}
