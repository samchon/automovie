import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeClub } from "../AutoMovieArchetypeClub";

/*
 * The measured club recipes, seed draw and model contacts retained by the bat
 * and screen practice prop.
 */
export namespace ClubBuild {

  /*
   * The values draw accepts at this place in its signature.
   */
  export type DrawMaterial = "wood" | "plastic";

  /*
   * What draw prepares for its caller.
   */
  export interface IDrawResult {
    /*
     * The prepared `builder` this call returns.
     */
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeClub.Affordance,
      AutoMovieArchetypeClub.Dimension
    >;

    /*
     * The prepared `d` this call returns.
     */
    d: Partial<Record<AutoMovieArchetypeClub.Dimension, number>>;
  }

  /*
   * Draw the bat or screen practice profile under its original club namespace.
   */
  export function draw(
    kind: AutoMovieArchetypeClub.Kind,
    params: Readonly<Omit<AutoMovieArchetypeClub.IParams, "kind">>,
    seed: number | undefined,
    name: string,
    material: DrawMaterial,
  ): IDrawResult {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeClub.Dimension> =
      new AutoMovieArchetypeDrawSession("club", AutoMovieArchetypeClub.UNITS, seed, params);
    const model: AutoMovieArchetypeDrawSession.IModel<
      AutoMovieArchetypeClub.Model,
      AutoMovieArchetypeClub.Dimension
    > = draw.model("model", params.model, AutoMovieArchetypeClub.MODELS[kind]);
    const d: Partial<Record<AutoMovieArchetypeClub.Dimension, number>> = {
      ...draw.dimensions(AutoMovieArchetypeClub.BANDS[kind], AutoMovieArchetypeClub.BANDS),
      ...model.figures,
    };
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeClub.Affordance,
      AutoMovieArchetypeClub.Dimension
    > = new AutoMovieArchetypeBuilder({ material, id: params.id, name, draw });
    return { builder, d };
  }

  /*
   * The values contacts accepts at this place in its signature.
   */
  export type ContactsGrip = "two-hand" | "power";

  /*
   * Attach the original grip and facing surface in the built model frame.
   * Parameter builder: The builder that receives the saved prop's contacts.
   * Parameter length: The model's full length along local Y, in metres.
   * Parameter thick: The radius at its scene-contact surface, in metres.
   * Parameter held: The model radius at the grip, in metres.
   * Parameter middle: The grip midpoint along local Y, in metres.
   * Parameter span: The extent of the grip along local Y, in metres.
   * Parameter grip: The grip convention used by the stored prop shape.
   */
  export function contacts(
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeClub.Affordance,
      AutoMovieArchetypeClub.Dimension
    >,
    length: number,
    thick: number,
    held: number,
    middle: number,
    span: number,
    grip: ContactsGrip,
  ): void {
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, middle, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: grip,
      aperture: 2 * held,
      length: span,
    });
    builder.affordance({
      id: "strike",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, length - AutoMovieArchetypeClub.SWEET, thick),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
  }
}
