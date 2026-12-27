/**
 * Where a frame lies that a rule places from others, how it moves with them, and
 * who carries it.
 *
 * Every rule answers for any inputs. Where it names no single place or attitude it
 * gives the one that it assumes and says why.
 *
 * @module
 */
export type { FrameDoubt } from "../internal/frame-rule/FrameDoubt";
export type { IFrameMeeting } from "../internal/frame-rule/IFrameMeeting";
export type { IFramePlace } from "../internal/frame-rule/IFramePlace";
export type { IFrameSurface } from "../internal/frame-rule/IFrameSurface";
export type { IRuledFrame } from "../internal/frame-rule/IRuledFrame";
export { fixFrame } from "../internal/frame-rule/fixFrame";
export { meetFrameSurfaces } from "../internal/frame-rule/meetFrameSurfaces";
export { placeAimed } from "../internal/frame-rule/placeAimed";
export { placeAligned } from "../internal/frame-rule/placeAligned";
export { placeBetween } from "../internal/frame-rule/placeBetween";
export { placeCarried } from "../internal/frame-rule/placeCarried";
export { placeMass } from "../internal/frame-rule/placeMass";
export { placeProjected } from "../internal/frame-rule/placeProjected";
