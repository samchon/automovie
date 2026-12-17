
import type { IAutoMovieHumanF1Engineering } from "../f1-contracts/IAutoMovieHumanF1Engineering";
import type { IAutoMovieHumanF1NativeLaw } from "../f1-contracts/IAutoMovieHumanF1NativeLaw";
import type {
  IAutoMovieHumanF1SegmentLengths,
} from "../f1-contracts/IAutoMovieHumanF1SegmentLengths";
import { HUMAN_F1_FIELD_MODEL_CHECKS } from "../f1-field-model/HUMAN_F1_FIELD_MODEL_CHECKS";
import { HUMAN_F1_FIELD_MODEL_CONSTRAINTS } from "../f1-field-model/HUMAN_F1_FIELD_MODEL_CONSTRAINTS";
import { HUMAN_F1_FIELD_MODEL_PRIMARY } from "../f1-field-model/HUMAN_F1_FIELD_MODEL_PRIMARY";
import { HUMAN_F1_FIELD_MODEL_REQUESTS } from "../f1-field-model/HUMAN_F1_FIELD_MODEL_REQUESTS";
import { HUMAN_F1_FIELD_MODEL_UNRESOLVED } from "../f1-field-model/HUMAN_F1_FIELD_MODEL_UNRESOLVED";

/**
 * The working anatomical field model of the F1 derivation (#3172, campaign #3151): which measurable fields account for f1's controls,
 * each with its unit, definition, frame, posture and source, the controls it drives and the owner that applies it, and which quantities
 * one reference person cannot identify.
 *
 * Primary fields are inside-out: joint centres and segment lengths, the segment frames and rest angles they fix, bony breadths where a
 * published bony breadth exists, then the tissue reach at each measurement site. Girths, tapes and stature are derived checks of the
 * generated source, never inputs, and are listed apart (`CHECKS`). The typed records the fields live in are declared by their owners and
 * only referenced here: `IPrimary` joins the segment lengths (`AutoMovieHumanF1SegmentLengths.IFields`) and the native path's tissue
 * inputs with the hip support. The
 * tape reading is `IAutoMovieHumanF1Engineering.IReading`. Each catalogue row
 * names the members it documents so a renamed member fails at compile time.
 * Documentation and audits read this model.
 */
export namespace AutoMovieHumanF1FieldModel {
  /**
   * The primary working fields of one person, by reference to their owners' declarations.
   */
  export interface IPrimary {
    /** Joint-centre segment lengths, mm, which move the chain's joint centres, frames and path runs. */
    lengths: IAutoMovieHumanF1SegmentLengths.IFields;

    /** The hip joint centre breadth and the directional tissue calipers at the measurement sites, mm. */
    tissue: IAutoMovieHumanF1NativeLaw.IFields;
  }

  /** A field's layer, from the skeleton outward. */
  export type Layer = "joint" | "length" | "frame" | "rest" | "bone" | "tissue" | "check";

  /** What f1 can say about a field: measured by its definition, identifiable from f1's controls, or not separable on one person. */
  export type Identifiability = "measured" | "identifiable" | "unresolved";

  /** A member of the typed working records a catalogue row documents. */
  export type Member =
    | `lengths.${keyof IAutoMovieHumanF1SegmentLengths.IFields}`
    | `tissue.${keyof IAutoMovieHumanF1NativeLaw.IFields}`
    | `checks.${keyof IAutoMovieHumanF1Engineering.IReading}`;

  /**
   * One working field or derived check.
   */
  export interface IField {
    /** The field's name, as its owner spells it. */
    name: string;
    /** Its layer. */
    layer: Layer;
    /**
     * The members of `IPrimary` or `IAutoMovieHumanF1Engineering.IReading` this
     * row documents. An empty or absent list marks a row without a typed member.
     */
    members?: readonly Member[];
    /** Its unit. */
    unit: string;
    /** Its written definition and standard. */
    definition: string;
    /** The frame it is expressed in. */
    frame: string;
    /** The posture its value holds in. */
    posture: string;
    /** Where f1's value comes from. */
    source: string;
    /** What f1 can say about it. */
    identifiable: Identifiability;
    /** The f1 controls it drives, by owner and member. */
    drives: readonly string[];
    /** The module that applies it, its shared joint owner. */
    owner: string;
  }

  /**
   * One quantity the model needs and one person cannot give.
   */
  export interface IUnresolved {
    /** The quantity. */
    quantity: string;
    /** Why f1 alone cannot identify it. */
    reason: string;
    /** What would identify it: a measurement, a source or another person. */
    needs: string;
    /** The issue that receives it: #3187 the public parameter type, #3205 the cross-person campaign; absent while undecided. */
    to?: "#3187" | "#3205";
  }

  /** The primary working fields, from the skeleton outward. */
  export const PRIMARY = HUMAN_F1_FIELD_MODEL_PRIMARY;

  /** The derived surface checks: read on the generated source, never written as inputs. */
  export const CHECKS = HUMAN_F1_FIELD_MODEL_CHECKS;

  /** What one person cannot give the model, with the issue that receives each. */
  export const UNRESOLVED = HUMAN_F1_FIELD_MODEL_UNRESOLVED;

  /**
   * Proposed domain constraints of the working fields, for the public parameter type (#3187). Each follows from the construction's own
   * premises or from an anatomical order that holds for every person; population ranges are left to the cross-person campaign.
   */
  export const CONSTRAINTS = HUMAN_F1_FIELD_MODEL_CONSTRAINTS;

  /** The changes this model asks of the native path's field types, whose owner applies them. */
  export const REQUESTS = HUMAN_F1_FIELD_MODEL_REQUESTS;
}
