import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import * as ServiceCabinet from "../internal/cabinet-and-appliance/ServiceCabinet";

/** Public operations for Auto Movie Archetype Pay Station. */
export namespace AutoMovieArchetypePayStation {
  /**
   * A parking pay station with a raised control head, a front contact and a
   * side contact.
   *
   * The measured StradaPAL cabinet, spacer and head preserve the installation's
   * dimensions. The measured contact set covers its exterior faces. The cabinet
   * rests on the floor at the origin and faces +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypePayStation.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypePayStation.Affordance,
    AutoMovieArchetypePayStation.Dimension
  > {
    const cabinet: ServiceCabinet.ICabinet<AutoMovieArchetypePayStation.Affordance> =
      ServiceCabinet.begin(
        "payStation",
        "pay station",
        "#2b5797",
        params,
        seed,
      );
    const {
      builder,
      width,
      height,
      depth,
    }: ServiceCabinet.ICabinet<AutoMovieArchetypePayStation.Affordance> =
      cabinet;
    builder.box(
      "spacer",
      AutoMovieEngineVector3.create(width, HEAD.spacer, depth),
      AutoMovieEngineVector3.create(0, height + HEAD.spacer / 2, 0),
      { color: "#2b5797" },
    );
    builder.box(
      "head",
      AutoMovieEngineVector3.create(HEAD.width, HEAD.height, HEAD.depth),
      AutoMovieEngineVector3.create(
        0,
        height + HEAD.spacer + HEAD.height / 2,
        0,
      ),
      { color: "#2b5797" },
    );
    ServiceCabinet.faces(cabinet);
    return cabinet.builder.build(cabinet.mass);
  }

  /**
   * The affordance ids, each a surface at the middle of a face of the body
   * under the head, with `+Y` out of it, where a person stands at or leans on
   * the station:
   *
   * - `front`: the body's front face on `+Z`, its `width` across and its `height`
   *   tall.
   * - `side`: the body's `+X` side face, on the right of someone facing the
   *   front, its `depth` across and its `height` tall.
   */
  export type Affordance = "front" | "side";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }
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
