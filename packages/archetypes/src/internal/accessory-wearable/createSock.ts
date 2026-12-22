import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import type { WornAmount } from "../worn-shared/WornAmount";
import { wornAdd } from "../worn-shared/wornAdd";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { ACCESSORY_LIMITS } from "./ACCESSORY_LIMITS";
import { ACCESSORY_UNITS } from "./ACCESSORY_UNITS";

type Dimension = AutoMovieArchetypeAccessoryWearable.Dimension;
type Affordance = AutoMovieArchetypeAccessoryWearable.Affordance;

/** A sock standing on its sole, toe toward `+Z`, its mouth at the top. */
export function createSock(
  params: AutoMovieArchetypeAccessoryWearable.ISockParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const footLength = wornSize("footLength");
  const legLength = wornSize("legLength");
  const ankle = wornScale(0.5, wornSize("ankleDiameter"));
  const thickness = wornSize("thickness");
  const footHeight = wornScale(2, ankle);
  const inner = wornSub(ankle, thickness);
  const top = wornAdd(footHeight, legLength);
  const back = wornScale(-1, ankle);
  const toeStart = wornSub(footLength, wornScale(2, ankle));
  const slice = (
    z: WornAmount<Dimension>,
    half: WornAmount<Dimension>,
    height: WornAmount<Dimension>,
  ) => [
    { x: wornScale(-1, half), y: 0, z },
    { x: half, y: 0, z },
    { x: half, y: height, z },
    { x: wornScale(-1, half), y: height, z },
  ];
  const cuff = (
    id: "cuffLeft" | "cuffRight",
    sign: 1 | -1,
  ): IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<Affordance>,
    Dimension
  > => ({
    id,
    kind: "handle",
    symmetry: "half",
    at: {
      part: null,
      offset: { x: wornScale(sign, ankle), y: top },
      facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    grip: "precision",
    aperture: thickness,
  });
  return {
    type: "model",
    location,
    id: id ?? "sock",
    name: "sock",
    draw: {
      family: "accessoryWearable",
      units: ACCESSORY_UNITS,
      seed,
      fixed,
      choices: { kind: { value: "sock", options: ACCESSORY_LIMITS } },
      constraints: [
        {
          terms: { ankleDiameter: 1, thickness: -4 },
          minimum: 0,
          reason: "The mouth has an opening inside its wall.",
        },
        {
          terms: { footLength: 1, ankleDiameter: -2 },
          minimum: 0,
          reason: "A foot is longer than the ankle is deep.",
        },
      ],
    },
    parts: [
      {
        id: "leg",
        shape: {
          type: "tube",
          segments: 20,
          stations: [
            { y: footHeight, outer: ankle, inner },
            { y: top, outer: ankle, inner },
          ],
        },
        color: "#e8e6e1",
        surface: "fabric",
      },
      {
        id: "foot",
        shape: {
          type: "loft",
          outer: [
            slice(back, ankle, footHeight),
            slice(toeStart, ankle, footHeight),
            slice(wornSub(footLength, ankle), wornScale(0.5, ankle), wornScale(0.5, footHeight)),
          ],
        },
        color: "#e8e6e1",
        surface: "fabric",
      },
    ],
    stands: true,
    sites: [
      cuff("cuffLeft", 1),
      cuff("cuffRight", -1),
      {
        id: "opening",
        kind: "circular-aperture",
        at: {
          part: null,
          offset: { y: top },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: inner,
      },
      {
        id: "heel",
        kind: "socket",
        at: {
          part: null,
          offset: { y: ankle, z: back },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "toe",
        kind: "socket",
        at: {
          part: null,
          offset: { y: wornScale(0.5, ankle), z: wornSub(footLength, ankle) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: { mass: wornSize("mass"), material: "fabric", acoustic: "soft" },
  };
}
