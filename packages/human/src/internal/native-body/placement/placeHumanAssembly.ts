import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicPose,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { admitHumanChainTopology } from "../../kinematics/chain-topology/admitHumanChainTopology";
import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import type { IHumanNeutralAssembly } from "./IHumanNeutralAssembly";
import { reposeHumanPlacementFamily } from "./reposeHumanPlacementFamily";
import { resolveHumanPlacementDirection } from "./resolveHumanPlacementDirection";
import { resolveHumanPlacementFrames } from "./resolveHumanPlacementFrames";
import { resolveHumanPlacementPoint } from "./resolveHumanPlacementPoint";

/**
 * Carry the measured families through one segment tree. Pose edits transport
 * stations with changes in path length. Length edits use local landmarks and
 * retain the material stations. Combining these two maps is unsupported.
 * Refit root loops only on the first read of a displaced surface.
 */
export function placeHumanAssembly(
  input: IHumanNeutralAssembly,
  pose?: IAutoMovieHumanF1Placement.IPose,
  chain?: readonly IAutoMovieHumanSegmentJoint[],
  locals?: IAutoMovieHumanF1Placement.ILocals,
  refit?: (
    placed: IAutoMovieHumanF1.IAssembly,
  ) => IAutoMovieHumanF1.IRootControls,
): IAutoMovieHumanF1.IAssembly {
  if (pose !== undefined && locals !== undefined)
    throw new Error(
      "assemble: a person's segment lengths are not carried through a pose yet",
    );
  const frames: IAutoMovieHumanF1Placement.IFrames = resolveHumanPlacementFrames(
    input.table.chain,
    input.reference,
    pose,
    admitHumanChainTopology(input.table.chain, chain ?? input.table.chain),
  );
  const references: Map<string, IAutoMovieHumanConicLoft.IFamily> = new Map();
  const maps: Map<string, ((station: number) => number) | null> = new Map();
  function place(
    family: IAutoMovieHumanConicLoft.IFamily,
  ): IAutoMovieHumanConicLoft.IFamily {
    if (references.has(family.name))
      throw new Error("assemble: duplicate family " + family.name);
    const posed: IAutoMovieHumanConicPose.IReposeResult =
      reposeHumanPlacementFamily(
        input.table,
        family,
        input.reference,
        frames,
        locals,
      );
    references.set(family.name, family);
    maps.set(family.name, posed.station);
    return posed.family;
  }
  const body: IAutoMovieHumanF1.IBody = {
    trunk: place(input.body.trunk),
    arm: place(input.body.arm),
    hand: place(input.body.hand),
    leg: place(input.body.leg),
    ear: place(input.body.ear),
    nose: place(input.body.nose),
    breast: place(input.body.breast),
  };
  const digits: IAutoMovieHumanF1.IDigit[] = input.digits.map(
    (digit: IAutoMovieHumanF1.IDigit): IAutoMovieHumanF1.IDigit => ({
      ...digit,
      family: place(digit.family),
    }),
  );
  const nostril: IAutoMovieHumanConicLoft.IFamily = place(input.nostril);
  let roots: IAutoMovieHumanF1.IRootControls | undefined =
    refit === undefined || (pose === undefined && chain === undefined)
      ? input.roots
      : undefined;
  const assembled: IAutoMovieHumanF1.IAssembly = {
    crotchProfile: input.crotchProfile,
    frames,
    get roots(): IAutoMovieHumanF1.IRootControls {
      roots ??= refit!(assembled);
      return roots;
    },
    set roots(value: IAutoMovieHumanF1.IRootControls) {
      roots = value;
    },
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
    point: (name: string): AutoMovieVector3Tuple =>
      resolveHumanPlacementPoint(input.table, name, frames, locals),
    direction: (name: string): AutoMovieVector3Tuple =>
      resolveHumanPlacementDirection(input.table, name, frames),
  };
  return assembled;
}
