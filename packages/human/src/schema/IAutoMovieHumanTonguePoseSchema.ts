import type { IAutoMovieHumanTonguePose } from "@automovie/interface";
import type { tags } from "typia";

/**
 * Optional tongue control weights for a typia validator or schema. Each signed
 * field pairs two opposite MetaHuman tongue controls in [-1, 1]; press is one
 * control in [0, 1].
 */
export type IAutoMovieHumanTonguePoseSchema = IAutoMovieHumanTonguePose & {
  /** The whole tongue slid forward past the incisors (1), or drawn back (-1). */
  protrusion?: number & tags.Minimum<-1> & tags.Maximum<1>;

  /** The dorsum raised toward the palate (1), or lowered to the floor of the mouth (-1). */
  height?: number & tags.Minimum<-1> & tags.Maximum<1>;

  /** The whole tongue turned toward the person's left (1), or right (-1). */
  lateral?: number & tags.Minimum<-1> & tags.Maximum<1>;

  /** The tip raised toward the alveolar ridge (1), or lowered (-1). */
  tipElevation?: number & tags.Minimum<-1> & tags.Maximum<1>;

  /** The tip turned toward the person's left (1), or right (-1). */
  tipLateral?: number & tags.Minimum<-1> & tags.Maximum<1>;

  /** The blade curled up and back (1), or down and under (-1). */
  curl?: number & tags.Minimum<-1> & tags.Maximum<1>;

  /** The dorsum rolled to face the person's left (1), or right (-1). */
  roll?: number & tags.Minimum<-1> & tags.Maximum<1>;

  /** The margins spread (1), or drawn together (-1). */
  width?: number & tags.Minimum<-1> & tags.Maximum<1>;

  /** The dorsum pressed up against the palate (1). */
  press?: number & tags.Minimum<0> & tags.Maximum<1>;
};
