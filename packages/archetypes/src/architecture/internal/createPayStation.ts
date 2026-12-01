import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypePayStation } from "../AutoMovieArchetypePayStation";
import { ServiceCabinet } from "./ServiceCabinet";

/*
 * A parking pay station with a raised control head, a front contact and a side
 * contact.
 *
 * The measured StradaPAL cabinet, spacer and head preserve the installation's
 * dimensions. The measured contact set covers its exterior faces. The cabinet
 * rests on the floor at the origin and faces +Z.
 * Parameter params: The scene identifier and any dimensions to fix inside their
 * bands.
 * Parameter seed: The seed for the draws the author leaves open.
 * Returns: The fixed model with its typed contacts.
 * If a supplied override lies outside the
 * selected profile.
 */
export function createPayStation(
  params: AutoMovieArchetypePayStation.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePayStation.Affordance,
  AutoMovieArchetypePayStation.Dimension
> {
  const cabinet: ServiceCabinet.ICabinet<AutoMovieArchetypePayStation.Affordance> =
    ServiceCabinet.begin("payStation", "pay station", "#2b5797", params, seed);
  const {
    builder,
    width,
    height,
    depth,
  }: ServiceCabinet.ICabinet<AutoMovieArchetypePayStation.Affordance> = cabinet;
  builder.box(
    "spacer",
    AutoMovieEngineVector3.create(width, HEAD.spacer, depth),
    AutoMovieEngineVector3.create(0, height + HEAD.spacer / 2, 0),
    { color: "#2b5797" },
  );
  builder.box(
    "head",
    AutoMovieEngineVector3.create(HEAD.width, HEAD.height, HEAD.depth),
    AutoMovieEngineVector3.create(0, height + HEAD.spacer + HEAD.height / 2, 0),
    { color: "#2b5797" },
  );
  ServiceCabinet.faces(cabinet);
  return cabinet.builder.build(cabinet.mass);
}

/*
 * A pay station's head on its body, metres: the StradaPAL's 90 mm spacer and
 * its 475 x 226 x 379 mm top.
 */
const HEAD: Readonly<IHead> = {
  spacer: 0.09,
  width: 0.475,
  height: 0.226,
  depth: 0.379,
};

interface IHead {
  spacer: number;
  width: number;
  height: number;
  depth: number;
}
