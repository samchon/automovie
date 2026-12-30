import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { EARBUDS_BUILDS } from "./EARBUDS_BUILDS";
import { EARBUDS_COLORS } from "./EARBUDS_COLORS";
import { EARBUDS_LIMITS } from "./EARBUDS_LIMITS";
import { EARBUDS_UNITS } from "./EARBUDS_UNITS";

/** One stemmed bud standing on its stem, its ear tip toward the wearer's ear. */
export function createEarbud(
  params: AutoMovieArchetypeEarbuds.IEarbudParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeEarbuds.Affordance,
  AutoMovieArchetypeEarbuds.Dimension
> {
  const build = { ...EARBUDS_BUILDS.earbud, ...params.build };
  const colors = { ...EARBUDS_COLORS.earbud, ...params.colors };
  const headDiameter = quantity("headDiameter");
  const stemDiameter = quantity("stemDiameter");
  const stemLength = quantity("stemLength");
  const head = scaled(0.5, headDiameter);
  const tip = scaled(0.5, quantity("tipDiameter"));
  // The stem ends inside the head.
  const center = sum(stemLength, scaled(difference<never>(1, build.neck), head));
  // The left bud's tip points toward the middle of the head, `-X`.
  const medial: 1 | -1 = params.side === "left" ? -1 : 1;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "earbud",
    name: "earbud",
    draw: {
      family: "earbuds",
      units: EARBUDS_UNITS,
      seed,
      fixed: params,
      choices: { kind: { value: "earbud", options: EARBUDS_LIMITS } },
      constraints: [
        {
          terms: { headDiameter: 1, stemDiameter: -2 },
          minimum: 0,
          reason: "The stem's end lies inside the round head.",
        },
      ],
    },
    parts: [
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: scaled(0.5, stemDiameter),
          from: { part: null },
          to: { part: null, offset: { y: stemLength } },
        },
        color: colors.shell,
        surface: "plastic",
      },
      {
        id: "head",
        shape: {
          type: "ellipsoid",
          radii: { x: head, y: head, z: head },
        },
        color: colors.shell,
        surface: "plastic",
      },
      {
        id: "tip",
        shape: {
          type: "ellipsoid",
          radii: { x: scaled(build.tip.depth, tip), y: tip, z: tip },
        },
        color: colors.tip,
        surface: "rubber",
        density: build.tip.density,
      },
    ],
    // The stem ends inside the head, and the tip is seated on it.
    fits: [
      { parts: ["stem", "head"], depth: scaled(build.neck, head) },
      { parts: ["head", "tip"], depth: larger(0, scaled(difference<never>(build.tip.depth, build.tip.seat), tip)) },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: center } },
        child: { part: "head" },
      },
      {
        parent: {
          part: null,
          offset: {
            x: scaled(medial, sum(head, scaled(build.tip.seat, tip))),
            y: center,
          },
        },
        child: { part: "tip" },
      },
    ],
    sites: touching([
      {
        id: "stemGrip",
        symmetry: "round",
        at: {
          part: "stem",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: stemDiameter,
        length: stemLength,
      },
      {
        id: "wear",
        at: {
          part: null,
          offset: {
            x: scaled(
              medial,
              sum(head, scaled(sum<never>(build.tip.seat, build.tip.depth), tip)),
            ),
            y: center,
          },
          facing: {
            out: { x: medial, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
      },
      {
        id: "touchPush",
        at: {
          part: null,
          offset: { x: scaled(scaled<never>(-1, medial), head), y: center },
          facing: {
            out: { x: scaled<never>(-1, medial), y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
        width: head,
        depth: head,
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
