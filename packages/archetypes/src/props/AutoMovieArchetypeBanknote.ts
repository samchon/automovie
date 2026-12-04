import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { TabletopStack } from "../internal/handheld-accessories/TabletopStack";

/** Public operations for Auto Movie Archetype Banknote. */
export namespace AutoMovieArchetypeBanknote {
  /**
   * One banknote lying flat.
   *
   * The note lies in the `XZ` plane, its long side along `X`, its origin the
   * centre of its underside. Notes bundle by the shared tabletop contacts
   * (`TabletopStack`): one note's `base` mounted on the next one's `top`, so a
   * counted note is taken from the top of the bundle.
   *
   * @param params The optional scene id.
   * @returns The inert note and its contact frames, metres.
   */
  export function create(
    params: AutoMovieArchetypeBanknote.IParams = {},
  ): AutoMovieArchetype<
    AutoMovieArchetypeBanknote.Affordance,
    AutoMovieArchetypeBanknote.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBanknote.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "banknote",
        { length: "m", width: "m", thickness: "m", mass: "kg" },
        undefined,
      );
    draw.derive("length", NOTE.length);
    draw.derive("width", NOTE.width);
    draw.derive("thickness", NOTE.thickness);
    draw.derive("mass", NOTE.mass);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeBanknote.Affordance,
      AutoMovieArchetypeBanknote.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? "banknote",
      name: "banknote",
      material: "paper",
      draw,
    });
    builder.box(
      "note",
      AutoMovieEngineVector3.create(NOTE.length, NOTE.thickness, NOTE.width),
      AutoMovieEngineVector3.create(0, NOTE.thickness / 2, 0),
      { color: "#7f9b72" },
    );
    TabletopStack.contacts(builder, NOTE.thickness, NOTE.thickness);
    return builder.build(NOTE.mass);
  }

  /**
   * The affordance ids. The note lies flat on its underside at the origin:
   *
   * - `grip`: the centre of the upper face, a handle the fingertips pinch in a
   *   precision grip across the note's thickness, its `+Y` up; any turn about
   *   it is the same grasp.
   * - `base`: the underside's centre at the origin, an unrotated socket set down
   *   on a table or on another note's `top`.
   * - `top`: the upper face's centre, one thickness up, an unrotated socket
   *   another note stacks on.
   */
  export type Affordance = TabletopStack.Contact;

  /** The note's length, width, thickness and mass. */
  export type Dimension = "length" | "width" | "thickness" | "mass";

  /** The scene id. */
  export interface IParams {
    /** The model's id, unique in a scene; `banknote` when absent. */
    id?: string;
  }

  /** The note's size, metres and kilograms. */
  export interface INote {
    /** The note's length along its long side, metres, as measured. */
    length: number;

    /** The note's width across its short side, metres, as measured. */
    width: number;

    /** The paper's thickness, read. */
    thickness: number;

    /** The note's mass, read. */
    mass: number;
  }
}

/*
 * A United States banknote: "6.14 length × 2.61 width × 0.0043 in thickness =
 * 156 × 66.3 × 0.11 mm" and "Approx. 1 g" (English Wikipedia, United States
 * one-dollar bill, read 2026-11-21).
 */
const NOTE: Readonly<AutoMovieArchetypeBanknote.INote> = {
  length: 0.156,
  width: 0.0663,
  thickness: 0.00011,
  mass: 0.001,
};
