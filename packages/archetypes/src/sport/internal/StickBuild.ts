import "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeStick } from "../AutoMovieArchetypeStick";
import { StickBuildData } from "./StickBuildData";

/*
 * The sport-stick draw and contacts shared by the individual shape producers.
 */
export namespace StickBuild {
  /*
   * What draw prepares for its caller.
   */
  export interface IDrawResult<Id extends AutoMovieArchetypeStick.Affordance> {
    /*
     * The prepared `builder` this call returns.
     */
    builder: AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeStick.Dimension>;

    /*
     * The prepared `d` this call returns.
     */
    d: Partial<Record<AutoMovieArchetypeStick.Dimension, number>>;
  }

  /*
   * Draw a stick profile in its original seed domain and prepare its builder.
   */
  export function draw<Id extends AutoMovieArchetypeStick.Affordance>(
    kind: AutoMovieArchetypeStick.Kind,
    params: Readonly<Omit<AutoMovieArchetypeStick.IParams, "kind">>,
    seed: number | undefined,
  ): IDrawResult<Id> {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeStick.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "stick",
        AutoMovieArchetypeStick.UNITS,
        seed,
        params,
      );
    const d: Partial<Record<AutoMovieArchetypeStick.Dimension, number>> =
      draw.dimensions(
        AutoMovieArchetypeStick.BANDS[kind],
        AutoMovieArchetypeStick.BANDS,
      );
    const builder: AutoMovieArchetypeBuilder<
      Id,
      AutoMovieArchetypeStick.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: kind === "lacrosse" ? "metal" : "wood",
      id: params.id,
      name: NAMES[kind],
      draw,
    });
    return { builder, d };
  }

  /*
   * The values contacts accepts at this place in its signature.
   */
  export type ContactsSymmetry = "half" | "round";

  /*
   * Declare the two-hand grip and a named playing face from the constructed
   * stick dimensions.
   * Parameter builder: The stick builder that receives the two contacts.
   * Parameter length: The total profile length along local Y, in metres.
   * Parameter head: The height of the head measured from the floor, in metres.
   * Parameter face: A point on the model's local playing face, in metres.
   * Parameter faceWidth: The width of the playing face along X, in metres.
   * Parameter symmetry: The grip symmetry from the shaft's section.
   * Parameter aperture: The measured grasp aperture in metres when the profile
   * gives one.
   */
  export function contacts(
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeStick.Affordance,
      AutoMovieArchetypeStick.Dimension
    >,
    length: number,
    head: number,
    face: IAutoMovieVector3,
    faceWidth: number,
    symmetry: ContactsSymmetry,
    aperture?: number,
  ): void {
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: symmetry,
      frame: AutoMovieArchetypeFrame.facing(
        StickBuildData.v(0, (length + head) / 2, 0),
        StickBuildData.v(0, 0, 1),
        StickBuildData.v(0, 1, 0),
      ),
      extent: null,
      grip: "two-hand",
      ...(aperture === undefined ? {} : { aperture }),
      length: length - head,
    });
    builder.affordance({
      id: "blade",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        face,
        StickBuildData.v(0, 0, 1),
        StickBuildData.v(1, 0, 0),
      ),
      extent: null,
      width: faceWidth,
      depth: head,
    });
  }
}

/*
 * The readable name of each kind.
 */
const NAMES: Readonly<Record<AutoMovieArchetypeStick.Kind, string>> = {
  iceHockey: "ice hockey stick",
  fieldHockey: "field hockey stick",
  lacrosse: "lacrosse crosse",
  cricketBat: "cricket bat",
};
