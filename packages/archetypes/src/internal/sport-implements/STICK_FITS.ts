import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { STICK_FIH_SOURCE } from "./STICK_FIH_SOURCE";

/** The least length a part of a stick may keep, metres. */
const LEAST: number = 0.001;

/** What the parts of each stick ask of one another. */
export const STICK_FITS: Readonly<
  Record<
    AutoMovieArchetypeStick.Kind,
    readonly IAutoMovieModelConstraint<AutoMovieArchetypeStick.Dimension>[]
  >
> = {
  iceHockey: [
    {
      terms: { length: 1, neck: -1 },
      minimum: LEAST,
      reason: "The shaft rises out of the heel.",
    },
    {
      terms: { reach: 1, bladeThickness: -1 },
      minimum: 0,
      reason: "The blade is longer than it is thick.",
    },
  ],
  fieldHockey: [
    {
      terms: { toeLength: 1, width: -2 },
      minimum: 0,
      reason: "The head turns up round an opening.",
    },
    {
      terms: { head: 1, toeLength: -0.5 },
      minimum: LEAST,
      reason: "The toe turns up no higher than the head.",
    },
    {
      terms: { length: 1, head: -1, gripLength: -1 },
      minimum: LEAST,
      reason: "The shaft shows between the head and the grip.",
    },
    {
      terms: { width: 1, ridge: -1 },
      minimum: 0,
      reason: "The back is no broader than the face.",
    },
    {
      terms: { depth: 1, edge: -1 },
      minimum: 0,
      reason: "The edges are no thicker than the stick.",
    },
    {
      // The gauge follows from the head's sizes, so the ring bounds it here.
      terms: { gauge: 1 },
      maximum: 0.051,
      reason: `The head passes through the ring of ${STICK_FIH_SOURCE}`,
    },
  ],
  lacrosse: [
    {
      terms: { length: 1, head: -1 },
      minimum: LEAST,
      reason: "The shaft rises out of the head.",
    },
    {
      terms: { pocketDepth: -1, ballSeat: 1, ballDiameter: 0.5, rim: 1 },
      minimum: 0,
      reason:
        "World Lacrosse Sixes Rule 2.2.1M, the top of a ball in the pocket not below the sidewall",
    },
  ],
  cricketBat: [
    {
      terms: { head: 1, length: -0.48 },
      minimum: 0,
      reason: "MCC Law 5, a handle at most 52% of the bat's length",
    },
    {
      terms: { length: 1, head: -1 },
      minimum: LEAST,
      reason: "The handle rises out of the blade.",
    },
    {
      terms: { head: 1, shoulder: -1, swell: -1 },
      minimum: LEAST,
      reason: "The blade is thickest below its shoulders.",
    },
    {
      terms: { depth: 1, edge: -1, camber: -1 },
      minimum: 0,
      reason: "The spine stands behind the edges.",
    },
    {
      terms: { depth: 1, toeDepth: -1 },
      minimum: 0,
      reason: "The blade thins toward its toe.",
    },
    {
      terms: { depth: 1, shoulderDepth: -1 },
      minimum: 0,
      reason: "The blade thins toward its shoulders.",
    },
    {
      terms: { width: 1, ridge: -1 },
      minimum: 0,
      reason: "The spine is no broader than the blade.",
    },
    {
      terms: { width: 1, crown: -1 },
      minimum: 0,
      reason: "The face's middle is no broader than the blade.",
    },
  ],
};
