import type { FrameDoubt as internalFrameDoubt } from "../internal/frame-rule/FrameDoubt";
import type { IFrameMeeting as internalIFrameMeeting } from "../internal/frame-rule/IFrameMeeting";
import type { IFramePlace as internalIFramePlace } from "../internal/frame-rule/IFramePlace";
import type { IFrameSurface as internalIFrameSurface } from "../internal/frame-rule/IFrameSurface";
import type { IRuledFrame as internalIRuledFrame } from "../internal/frame-rule/IRuledFrame";
import { fixFrame as internalFixFrame } from "../internal/frame-rule/fixFrame";
import { meetFrameSurfaces as internalMeetFrameSurfaces } from "../internal/frame-rule/meetFrameSurfaces";
import { placeAimed as internalPlaceAimed } from "../internal/frame-rule/placeAimed";
import { placeBetween as internalPlaceBetween } from "../internal/frame-rule/placeBetween";
import { placeMass as internalPlaceMass } from "../internal/frame-rule/placeMass";
import { placeProjected as internalPlaceProjected } from "../internal/frame-rule/placeProjected";

/**
 * Where a frame lies that a rule places from others, how it moves with them, and
 * who carries it.
 *
 * Every rule answers for any inputs. Where it names no single place or attitude it
 * gives the one that it assumes and says why.
 */
export namespace AutoMovieGeometryFrameRuleOperations {
  export type FrameDoubt = internalFrameDoubt;
  export type IFrameMeeting = internalIFrameMeeting;
  export type IFramePlace = internalIFramePlace;
  export type IFrameSurface = internalIFrameSurface;
  export type IRuledFrame = internalIRuledFrame;
  /** Fix a frame to another one, which carries it whole. */
  export const fixFrame = internalFixFrame;
  /** Place a frame at the weighted mean of others. */
  export const placeBetween = internalPlaceBetween;
  /** Turn a frame so that one of its axes meets the origin of another. */
  export const placeAimed = internalPlaceAimed;
  /** Lay a frame along a line onto the first surface that it meets. */
  export const placeProjected = internalPlaceProjected;
  /** Place a frame on the common centre of several masses. */
  export const placeMass = internalPlaceMass;
  /** Find the first of several surfaces that a line meets. */
  export const meetFrameSurfaces = internalMeetFrameSurfaces;
}
