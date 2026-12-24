import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";

type Dimension = AutoMovieArchetypeProductionGear.Dimension;

/** Turns a round part's own `+Y` to the model's `+X`. */
const LYING = { z: -90 } as const;

/**
 * A boom pole lying along `+X` with two hand sleeves, its inner tube and
 * microphone drawing out toward `+X` through a locking collar.
 *
 * @todo The compiler has no pose that lays a model down on two of its parts. The
 *   pole then lies on its microphone and its lower sleeve; until then it lies
 *   level on the thicker of the two.
 */
export function declareBoomPole(
  params: AutoMovieArchetypeProductionGear.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
  { sleeve, collar, capsule }: AutoMovieArchetypeProductionGear.IBuild,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProductionGear.Affordance,
  Dimension
> {
  const diameter = quantity<Dimension>("diameter");
  const outerLength = quantity<Dimension>("outerLength");
  const innerDiameter = quantity<Dimension>("innerDiameter");
  const innerLength = quantity<Dimension>("innerLength");
  const micDiameter = quantity<Dimension>("micDiameter");
  const micLength = quantity<Dimension>("micLength");
  const front = scaled(0.5, outerLength);
  const innerEnd = sum(front, micDiameter);
  const bore = scaled(0.5, diameter);
  const sleeveLength = scaled(sleeve.length, outerLength);
  const sleeveRadius = scaled(sleeve.diameter / 2, diameter);
  const micRadius = scaled(0.5, micDiameter);
  const across = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: 1, y: 0, z: 0 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "boomPole",
    name: "boom pole",
    draw,
    stands: true,
    relations: [
      { type: "apart", things: ["upperSleeve"], from: ["lowerSleeve", "lockCollar"] },
    ],
    parts: [
      roundPart(
        "outerTube",
        bore,
        outerLength,
        "#2a2c31",
        scaled(0.5, innerDiameter),
      ),
      roundPart("lowerSleeve", sleeveRadius, sleeveLength, "#151517", bore),
      roundPart("upperSleeve", sleeveRadius, sleeveLength, "#151517", bore),
      roundPart("lockCollar", scaled(collar / 2, diameter), diameter, "#8a8f96", bore),
      roundPart("innerTube", scaled(0.5, innerDiameter), innerLength, "#8a8f96"),
      {
        id: "capsule",
        shape: {
          type: "tube",
          segments: 24,
          stations: capsule.map(({ at, width }) => ({
            y: scaled(at, micLength),
            outer: scaled(width, micRadius),
          })),
        },
        color: "#3a3d42",
      },
    ],
    connections: [
      placeAt("outerTube", { x: scaled(-1, front) }, undefined, LYING),
      placeAt("lowerSleeve", { x: scaled(-1, front) }, undefined, LYING),
      placeAt(
        "upperSleeve",
        { x: difference(scaled(sleeve.upper, outerLength), sleeveLength) },
        undefined,
        LYING,
      ),
      placeAt("lockCollar", { x: difference(front, diameter) }, undefined, LYING),
      placeAt(
        "innerTube",
        { x: difference(innerEnd, innerLength) },
        undefined,
        LYING,
      ),
      placeAt("capsule", { x: innerEnd }, undefined, LYING),
    ],
    joints: [
      {
        id: "extension",
        kind: "slider",
        at: { part: "innerTube", axes: "model", facing: across },
        travel: quantity<Dimension>("extension"),
        carries: ["innerTube", "capsule"],
        rides: null,
      },
    ],
    sites: touching([
      ...(["lower", "upper"] as const).map((place) => ({
        id: `${place}Grip` as const,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          part: `${place}Sleeve`,
          axes: "model" as const,
          align: { y: "center" as const },
          facing: across,
        },
        grip: "power" as const,
        aperture: scaled<Dimension>(2, sleeveRadius),
        length: sleeveLength,
      })),
      {
        id: "micCapsule",
        kind: "socket",
        direction: "along",
        at: {
          part: "capsule",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        rides: "extension",
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "aluminium" },
  };
}
