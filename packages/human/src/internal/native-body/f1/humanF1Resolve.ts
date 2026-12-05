import type { IAutoMovieHumanConicLoft, IAutoMovieHumanF1, IAutoMovieHumanF1Placement, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { humanF1PlacementDirection } from "../f1-placement/humanF1PlacementDirection";
import { humanF1PlacementFrames } from "../f1-placement/humanF1PlacementFrames";
import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";
import { humanF1PlacementRepose } from "../f1-placement/humanF1PlacementRepose";
import { HUMAN_F1_BODY } from "./HUMAN_F1_BODY";
import { HUMAN_F1_CROTCH } from "./HUMAN_F1_CROTCH";
import { HUMAN_F1_DIGITS } from "./HUMAN_F1_DIGITS";
import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";
import { humanF1Auricular } from "./humanF1Auricular";
import { humanF1LegacyArmscye } from "./humanF1LegacyArmscye";
import { humanF1LegacyMammary } from "./humanF1LegacyMammary";
import { humanF1LegacyNostril } from "./humanF1LegacyNostril";
import { AutoMovieHumanF1Nostril } from "../../head/AutoMovieHumanF1Nostril";
import { AutoMovieHumanF1RootControls } from "../../root-attachment/AutoMovieHumanF1RootControls";
import { admitHumanChainTopology } from "../../body-surface/admitHumanChainTopology";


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
export function humanF1Resolve(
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
    humanF1PlacementFrames(
      pose,
      admitHumanChainTopology(
        HUMAN_F1_PLACING_CHAIN,
        chain ?? HUMAN_F1_PLACING_CHAIN,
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
    } = humanF1PlacementRepose(family, frames, locals);
    references.set(family.name, family);
    maps.set(family.name, posed.station);
    return posed.family;
  }
  const body: typeof HUMAN_F1_BODY = {
    trunk: place(HUMAN_F1_BODY.trunk),
    arm: place(HUMAN_F1_BODY.arm),
    hand: place(HUMAN_F1_BODY.hand),
    leg: place(HUMAN_F1_BODY.leg),
    ear: place(HUMAN_F1_BODY.ear),
    nose: place(HUMAN_F1_BODY.nose),
    breast: place(HUMAN_F1_BODY.breast),
  };
  const digits: IAutoMovieHumanF1.IDigit[] = HUMAN_F1_DIGITS.map(
    (digit: IAutoMovieHumanF1.IDigit): IAutoMovieHumanF1.IDigit => ({
      ...digit,
      family: place(digit.family),
    }),
  );
  const nostril: IAutoMovieHumanConicLoft.IFamily = place(
    AutoMovieHumanF1Nostril,
  );
  const assembled: IAutoMovieHumanF1.IAssembly = {
    crotchProfile: HUMAN_F1_CROTCH,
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
      humanF1PlacementPoint(name, frames, locals),
    direction: (name: string): [number, number, number] =>
      humanF1PlacementDirection(name, frames),
  };
  if (legacy && (pose !== undefined || chain !== undefined)) {
    let roots: IAutoMovieHumanF1.IAssembly["roots"] | undefined;

    // Frame-only assembly consumers do not request or build root geometry.
    Object.defineProperty(assembled, "roots", {
      enumerable: true,
      configurable: true,
      get: (): IAutoMovieHumanF1.IAssembly["roots"] => {
        roots ??= {
          arm: [humanF1LegacyArmscye(1, assembled), humanF1LegacyArmscye(-1, assembled)],
          breast: [humanF1LegacyMammary(1, assembled), humanF1LegacyMammary(-1, assembled)],
          nose: humanF1LegacyNostril(assembled),
          ear: humanF1Auricular(assembled),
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
