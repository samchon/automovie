import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IFixtureDrawContactWriter } from "../mounted-fixtures/IFixtureDrawContactWriter";

import type { IServiceCabinetCabinet } from "./IServiceCabinetCabinet";
import type { ServiceCabinetFacesContact } from "./ServiceCabinetFacesContact";
import type { ServiceCabinetFacesChoice } from "./ServiceCabinetFacesChoice";

/**
 * Put the stand and push contacts on the cabinet's front and right side.
 * Parameter cabinet: The already built cabinet and its dimensions.
 */
export function facesServiceCabinet(
  cabinet: Pick<IServiceCabinetCabinet<ServiceCabinetFacesContact>, ServiceCabinetFacesChoice> & {
    builder: IFixtureDrawContactWriter<ServiceCabinetFacesContact>;
  },
): void {
  const { builder, width, height, depth }: typeof cabinet = cabinet;
  builder.affordance({
    id: "front",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, height / 2, depth / 2),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width,
    depth: height,
  });
  builder.affordance({
    id: "side",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(width / 2, height / 2, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    width: depth,
    depth: height,
  });
}
