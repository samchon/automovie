import type { IAutoMovieHumanConstruction } from "@automovie/interface";

import { AutoMovieHumanEmptyProbes } from "../../generation/anatomy/AutoMovieHumanEmptyProbes";
import { checkHumanSublabialRelief } from "../../internal/head/mouth-construction/checkHumanSublabialRelief";
import { HUMAN_F1_EMPTY_PROBES } from "../../internal/native-body/HUMAN_F1_EMPTY_PROBES";
import { AutoMovieHumanF1 } from "../../internal/native-body/f1/AutoMovieHumanF1";
import { HUMAN_F1_ASSEMBLY_PROVIDER } from "../../internal/native-body/f1/HUMAN_F1_ASSEMBLY_PROVIDER";
import type { IHumanMasterLodProfile } from "../../internal/native-body/master-lod/IHumanMasterLodProfile";
import type { IHumanAssemblyProvider } from "../../internal/native-body/placement/IHumanAssemblyProvider";

/**
 * Every person the package defines, as the capture subjects offer them: the
 * person's authored families, how its surface is generated, and the poses it
 * can be drawn in.
 *
 * The first pose is the canonical reference. The remaining names select
 * the capture matrices the draw module builds from the same neutral skin.
 */
export const HUMAN_CAPTURE_PEOPLE: Readonly<
  Record<
    string,
    IHumanCapturePeopleEntry
  >
> = {
  f1: {
    get assembly(): IHumanAssemblyProvider {
      const relief = HUMAN_F1_ASSEMBLY_PROVIDER.neutral.body.trunk.reliefs?.find(
        (item) => item.name === "trunk.mouth",
      );
      if (relief === undefined)
        throw new Error("Missing reference mouth relief");
      checkHumanSublabialRelief(relief, 6, 16);
      return HUMAN_F1_ASSEMBLY_PROVIDER;
    },
    masterLod: AutoMovieHumanF1.masterLod,
    members: AutoMovieHumanF1.FAMILIES,
    create: (): IAutoMovieHumanConstruction.IPiece[] =>
      AutoMovieHumanF1.create(),
    poses: [
      "reference",
      "conic-inputs",
      "loft-grid",
      "pose-matrix",
      "pose-matrix-corrective",
      "pose-matrix-lbs",
      "pose-matrix-nocorrective",
      "pose-closeups",
      "body-matrix",
      "body-closeups",
      "expression-matrix",
      "report",
      "report-dressed",
      "mouth-matrix",
      "combined-matrix",
      "viseme-matrix",
      "tongue-matrix",
      "contact-matrix-before",
      "contact-matrix",
      "hair-matrix",
      "underwear",
      "dressed",
    ],
    probes: (): AutoMovieHumanEmptyProbes.IProbe[] =>
      AutoMovieHumanEmptyProbes.list(HUMAN_F1_EMPTY_PROBES),
  },
};

interface IHumanCapturePeopleEntry {
  readonly assembly: IHumanAssemblyProvider;
  readonly masterLod: () => IHumanMasterLodProfile;

  /*
   * The authored families the surface is lofted from, with their mirroring.
   */
  readonly members: readonly IAutoMovieHumanConstruction.IMember[];

  /*
   * Generate the surface pieces, metres in the figure's frame (forward +X,
   * up +Y, left +Z).
   */
  readonly create: () => IAutoMovieHumanConstruction.IPiece[];

  /*
   * The poses the person can be drawn in, the canonical one first.
   */
  readonly poses: readonly string[];

  /*
   * List the points the person's skin must leave empty, millimetres in the
   * figure's frame, each placed or with its reason.
   */
  readonly probes: () => AutoMovieHumanEmptyProbes.IProbe[];
}
