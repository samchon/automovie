/**
 * Sites on parts that are made of points, such as a cloth, a cord or a soft body.
 *
 * Whoever moves such a part and whoever plays its movement call these, so that a thing that
 * hangs on it is in one place for both.
 *
 * @module
 */
export type { ILooseBlock } from "../internal/loose-site/ILooseBlock";
export type { ILooseMatter } from "../internal/loose-site/ILooseMatter";
export type { ILooseSite } from "../internal/loose-site/ILooseSite";
export type { ILooseSitePlace } from "../internal/loose-site/ILooseSitePlace";
export type { ILooseSiteTurns } from "../internal/loose-site/ILooseSiteTurns";
export { followLooseSite } from "../internal/loose-site/followLooseSite";
export { followLooseSites } from "../internal/loose-site/followLooseSites";
export { placeLooseSite } from "../internal/loose-site/placeLooseSite";
export { turnLooseSite } from "../internal/loose-site/turnLooseSite";
