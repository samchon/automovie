import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCareItem } from "../../models/props/equipment/AutoMovieArchetypeCareItem";
import type { AutoMovieArchetypeLipstick } from "../../models/props/equipment/AutoMovieArchetypeLipstick";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import { drawCareItem } from "./drawCareItem";

type Dimension = AutoMovieArchetypeCareItem.Dimension;

/** An authored turn that brings the bullet out, degrees. */
const TURN: number = 360;

/** Turns a round part's own `+Y` to the model's `+Z`. */
const ALONG = { x: 90 } as const;
const UP = { x: 0, y: 1, z: 0 } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;
const BACK = { x: 0, y: 0, z: -1 } as const;

/**
 * A lipstick case lying along `+Z`, its bullet out of its far end. The ring at
 * its near end turns the bullet down into the hollow case; a stated cap slides
 * over the bullet and off again.
 */
export function createLipstickArchetype(
  params: AutoMovieArchetypeLipstick.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLipstick.Affordance, Dimension> {
  const capped: boolean = params.capLength !== undefined;
  const width = quantity<Dimension>("width");
  const caseLength = quantity<Dimension>("caseLength");
  const baseLength = quantity<Dimension>("baseLength");
  const bore = quantity<Dimension>("bore");
  const exposure = quantity<Dimension>("exposure");
  const capLength = quantity<Dimension>("capLength");
  const bullet = scaled<Dimension>(0.5, quantity("tipDiameter"));
  const outer = scaled<Dimension>(0.5, width);
  // The wall takes half of what the bullet leaves of the case.
  const inner = scaled<Dimension>(0.5, sum(bullet, outer));
  const capEnd = scaled<Dimension>(0.5, difference(capLength, exposure));
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "careItem",
    name: GROOMING_PROP_DRAW_NAMES.lipstick,
    draw: drawCareItem("lipstick", { turn: TURN, ...params }, seed),
    parts: [
      roundPart<Dimension>("base", outer, baseLength, "#c9a24b"),
      roundPart<Dimension>("case", outer, bore, "#1d1f22", inner),
      // The cup fills the case below the bullet, and touches its floor when in.
      roundPart<Dimension>(
        "cup",
        scaled(0.5, sum(bullet, inner)),
        difference(bore, exposure),
        "#c9a24b",
      ),
      roundPart<Dimension>("bullet", bullet, exposure, "#b22234"),
      ...(capped
        ? [
            roundPart<Dimension>(
              "cap",
              outer,
              difference(capLength, capEnd),
              "#1d1f22",
              inner,
            ),
            roundPart<Dimension>("capEnd", outer, capEnd, "#1d1f22"),
          ]
        : []),
    ],
    stands: true,
    connections: [
      placeAt<Dimension>("base", {}, undefined, ALONG),
      placeAt<Dimension>("case", { z: baseLength }, undefined, ALONG),
      placeAt<Dimension>(
        "cup",
        { z: sum(baseLength, exposure) },
        undefined,
        ALONG,
      ),
      placeAt<Dimension>("bullet", { z: caseLength }, undefined, ALONG),
      ...(capped
        ? [
            placeAt<Dimension>("cap", { z: caseLength }, undefined, ALONG),
            placeAt<Dimension>(
              "capEnd",
              { z: sum(caseLength, difference(capLength, capEnd)) },
              undefined,
              ALONG,
            ),
          ]
        : []),
    ],
    joints: touching([
      {
        id: "twist",
        kind: "knob",
        at: {
          part: "base",
          align: { y: "min" },
          axes: "model",
          facing: { out: BACK },
        },
        grip: "precision",
        aperture: width,
        travel: quantity("turn"),
        carries: ["base"],
        rides: null,
      },
      {
        id: "bullet",
        kind: "slider",
        at: {
          part: "bullet",
          align: { y: "min" },
          axes: "model",
          facing: { out: UP, along: BACK },
        },
        follows: { type: "stroke", id: "twist", travel: exposure },
        carries: ["cup", "bullet"],
        rides: null,
      },
      ...(capped
        ? ([
            {
              id: "cap",
              kind: "slider",
              at: {
                part: "cap",
                align: { y: "min" },
                axes: "model",
                facing: { out: UP, along: AHEAD },
              },
              travel: capLength,
              carries: ["cap", "capEnd"],
              rides: null,
            },
          ] as const)
        : []),
    ]),
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "case",
          align: { y: "center" },
          axes: "model",
          facing: { out: UP, along: AHEAD },
        },
        grip: "precision",
        aperture: width,
        length: bore,
      },
      {
        id: "face",
        kind: "surface",
        direction: "along",
        at: {
          part: "bullet",
          align: { y: "max" },
          axes: "model",
          facing: { out: AHEAD },
        },
      },
      ...(capped
        ? ([
            {
              id: "capGrip",
              kind: "handle",
              symmetry: "round",
              at: {
                part: "cap",
                align: { y: "center" },
                axes: "model",
                facing: { out: UP, along: AHEAD },
              },
              grip: "precision",
              aperture: width,
              length: difference(capLength, capEnd),
            },
          ] as const)
        : []),
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
