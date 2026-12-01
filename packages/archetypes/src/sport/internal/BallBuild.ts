import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieAcousticMaterial,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeBall } from "../AutoMovieArchetypeBall";

/*
 * The ball and puck specifications, draw and local grip and top contacts.
 */
export namespace BallBuild {
  /*
   * The values draw accepts at this place in its signature.
   */
  export type DrawMaterial = "composite" | "rubber";

  /*
   * What draw prepares for its caller.
   */
  export interface IDrawResult<Id extends AutoMovieArchetypeBall.Affordance> {
    /*
     * The prepared `builder` this call returns.
     */
    builder: AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeBall.Dimension>;

    /*
     * The prepared `d` this call returns.
     */
    d: Partial<Record<AutoMovieArchetypeBall.Dimension, number>>;
  }

  /*
   * The saved kinds in their original order.
   */
  export const KINDS: readonly AutoMovieArchetypeBall.Kind[] = [
    "football",
    "futsal",
    "basketball",
    "volleyball",
    "handball",
    "tennis",
    "tableTennis",
    "padel",
    "squash",
    "baseball",
    "softball",
    "golf",
    "cricket",
    "bowling",
    "pool",
    "rugby",
    "americanFootball",
    "fieldHockey",
    "lacrosse",
    "puck",
  ];

  /*
   * Draw the selected shape profile in the original ball seed namespace. A
   * composite ball declares the acoustic class it sounds as when struck.
   */
  export function draw<Id extends AutoMovieArchetypeBall.Affordance>(
    kind: AutoMovieArchetypeBall.Kind,
    params: Readonly<Omit<AutoMovieArchetypeBall.IParams, "kind">>,
    seed: number | undefined,
    material: DrawMaterial,
    acoustic?: AutoMovieAcousticMaterial,
  ): IDrawResult<Id> {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBall.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "ball",
        AutoMovieArchetypeBall.UNITS,
        seed,
        params,
      );
    const d: Partial<Record<AutoMovieArchetypeBall.Dimension, number>> =
      draw.dimensions(
        AutoMovieArchetypeBall.BANDS[kind],
        AutoMovieArchetypeBall.BANDS,
      );
    const builder: AutoMovieArchetypeBuilder<
      Id,
      AutoMovieArchetypeBall.Dimension
    > = new AutoMovieArchetypeBuilder({
      material,
      acoustic,
      id: params.id,
      name: kind === "puck" ? "puck" : `${kind} ball`,
      draw,
    });
    return { builder, d };
  }

  /*
   * Declare a centre grip and upper contact for a shape whose lowest point lies
   * at the ground origin.
   * Parameter builder: The ball or puck builder that receives the contacts.
   * Parameter diameter: The short diameter in metres. It selects the grip pattern.
   * Parameter high: The model's height from the floor in metres. It sets the grip
   * aperture and top coordinate.
   */
  export function contacts(
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeBall.Affordance,
      AutoMovieArchetypeBall.Dimension
    >,
    diameter: number,
    high: number,
  ): void {
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      high / 2,
      0,
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        centre,
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: diameter > AutoMovieArchetypeBall.TWO_HANDS ? "two-hand" : "power",
      aperture: high,
    });
    builder.affordance({
      id: "top",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, high, 0),
      ),
      extent: null,
    });
  }
}
