import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHairTie } from "../../models/props/equipment/AutoMovieArchetypeHairTie";
import { wornLimit } from "../worn-shared/wornLimit";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { HAIR_TIE_UNITS } from "./HAIR_TIE_UNITS";

type Dimension = AutoMovieArchetypeHairTie.Dimension;
type Affordance = AutoMovieArchetypeHairTie.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** A ring lying flat, in two halves that a stretch joint draws apart along X. */
export function createHairTieArchetype(
  params: AutoMovieArchetypeHairTie.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind, location, id, ...fixed } = params;
  const diameter = wornSize("diameter");
  const thickness = wornSize("thickness");
  const stretch = wornSize("stretch");
  const tube = wornScale(0.5, thickness);
  const radius = wornSub(wornScale(0.5, diameter), tube);
  const color: string = kind === "scrunchie" ? "#8b5a83" : "#1d1f22";
  const halves = [
    { side: "Left", arc: { from: -90, to: 90 }, sign: 1, lead: true },
    { side: "Right", arc: { from: 90, to: 270 }, sign: -1, lead: false },
  ] as const;
  const parts: Node<IAutoMovieModelElement>[] = halves.map(
    ({ side, arc }): Node<IAutoMovieModelElement> => ({
      id: `half${side}`,
      shape: {
        type: "torus",
        radius,
        tube,
        arc,
        segments: 16,
        ...(kind === "scrunchie" ? { sides: 10 } : { round: true }),
      },
      color,
      surface: "fabric",
    }),
  );
  const joints: Node<IAutoMovieModelJoint<Affordance>>[] = halves.map(
    ({ side, sign, lead }): Node<IAutoMovieModelJoint<Affordance>> => ({
      id: lead ? "stretch" : "stretchRight",
      kind: "slider",
      at: {
        part: null,
        offset: { y: tube },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: sign, y: 0, z: 0 } },
      },
      ...(lead
        ? { travel: stretch }
        : { follows: { type: "ratio", id: "stretch", ratio: 1 } }),
      carries: [`half${side}`],
      rides: null,
    }),
  );
  const grip = (
    id: "stretchGripLeft" | "stretchGripRight",
    sign: 1 | -1,
    rides: "stretch" | "stretchRight",
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    kind: "handle",
    symmetry: "half",
    at: {
      part: null,
      offset: { x: wornScale(sign, radius), y: tube },
      facing: { out: { x: -sign, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    rides,
    grip: "precision",
    aperture: thickness,
  });
  const centre = (
    id: "wristWear" | "hairWear",
    out: 1 | -1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    kind: "socket",
    at: {
      part: null,
      offset: { y: tube },
      facing: { out: { x: 0, y: out, z: 0 }, along: { x: 1, y: 0, z: 0 } },
    },
  });
  return {
    type: "model",
    location,
    id: id ?? "hairTie",
    name: "hair tie",
    draw: {
      family: "hairTie",
      units: HAIR_TIE_UNITS,
      seed,
      fixed,
      limits: {
        diameter: wornLimit("m", "A loop has a diameter."),
        thickness: wornLimit("m", "A band has a thickness."),
        stretch: wornLimit("m", "Each half draws out."),
        mass: wornLimit("kg", "A weighed tie."),
      },
      constraints: [
        {
          terms: { diameter: 1, thickness: -4 },
          minimum: 0,
          reason: "A loop has an opening inside its band.",
        },
        {
          terms: { diameter: 0.75, stretch: -1 },
          minimum: 0,
          reason: "A stretched loop is at most two and a half times as wide.",
        },
      ],
    },
    parts,
    connections: [
      { parent: { part: null, offset: { y: tube } }, child: { part: "halfLeft" } },
      { parent: { part: null, offset: { y: tube } }, child: { part: "halfRight" } },
    ],
    joints,
    sites: [
      centre("wristWear", 1),
      centre("hairWear", -1),
      grip("stretchGripLeft", 1, "stretch"),
      grip("stretchGripRight", -1, "stretchRight"),
      {
        id: "mouthHold",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: tube, z: radius },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: "stretch",
        grip: "precision",
        aperture: thickness,
      },
    ],
    physics: { mass: wornSize("mass"), material: "fabric", acoustic: "soft" },
  };
}
