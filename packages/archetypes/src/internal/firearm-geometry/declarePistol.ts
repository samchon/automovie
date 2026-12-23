import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { HANDGUN_ACTIONS_SIZES } from "../stage-mechanisms/HANDGUN_ACTIONS_SIZES";
import { HANDGUN_NAMES } from "../stage-mechanisms/HANDGUN_NAMES";
import { HANDGUN_RACK } from "../stage-mechanisms/HANDGUN_RACK";
import { declareHandgunHold } from "./declareHandgunHold";

type Dimension = AutoMovieArchetypeHandgun.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/**
 * A self-loading pistol: the slide over the grip, as long as the pistol and
 * reaching behind the backstrap, with both sights on its top.
 */
export function declarePistol(
  location: IAutoMovieCompilerLocation,
  frame: "fullSize" | "compact",
  rounds: number,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHandgun.Affordance, Dimension> {
  const { slide, grip } = HANDGUN_ACTIONS_SIZES;
  const steel: string = "#2c2f33";
  const width: Quantity = { dimension: "width" };
  const tall: Quantity = {
    operator: "-",
    left: { dimension: "height" },
    right: slide.height,
  };
  const hold = declareHandgunHold(tall, steel);
  return {
    type: "model",
    location,
    id: id ?? frame,
    name: HANDGUN_NAMES[frame],
    draw,
    parts: [
      ...hold.parts,
      {
        // The magazine fills the grip; an empty pistol's rounds weigh nothing.
        id: "rounds",
        mass: rounds,
        opacity: 0,
        shape: {
          type: "box",
          width: grip,
          height: tall,
          depth: { dimension: "gripDepth" },
        },
      },
      {
        id: "slide",
        color: steel,
        shape: {
          type: "box",
          width,
          height: slide.height,
          depth: { dimension: "length" },
        },
      },
    ],
    connections: [
      ...hold.connections,
      { parent: { part: "grip" }, child: { part: "rounds" } },
      {
        parent: {
          part: "grip",
          align: { y: "max", z: "min" },
          offset: { z: -slide.behind },
        },
        child: { part: "slide", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      ...hold.joints,
      {
        id: "slide",
        kind: "slider",
        at: {
          part: "slide",
          align: { z: "min" },
          offset: { z: slide.pinch },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        grip: "power",
        aperture: width,
        travel: HANDGUN_RACK,
        carries: ["slide"],
        rides: null,
      },
    ],
    sites: [
      ...hold.sites,
      {
        id: "sight",
        kind: "surface",
        at: {
          part: "slide",
          align: { y: "max", z: "min" },
          offset: { z: slide.sight },
        },
      },
      {
        id: "frontSight",
        kind: "surface",
        at: {
          part: "slide",
          align: { y: "max", z: "min" },
          offset: {
            z: {
              operator: "+",
              left: slide.sight,
              right: { dimension: "sightRadius" },
            },
          },
        },
      },
      {
        // The barrel stays when the slide is drawn back.
        id: "muzzle",
        kind: "surface",
        direction: "along",
        at: {
          part: "slide",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        rides: null,
      },
      {
        id: "magazine",
        kind: "socket",
        at: {
          part: "grip",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: {
      mass: { operator: "+", left: { dimension: "mass" }, right: rounds },
      material: "composite",
      acoustic: "metal",
    },
  };
}
