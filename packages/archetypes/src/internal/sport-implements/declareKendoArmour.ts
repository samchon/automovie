import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeKendoArmour } from "../../sport/equipment/AutoMovieArchetypeKendoArmour";
import { KENDO_ARMOUR_PAD } from "./KENDO_ARMOUR_PAD";

type Built = Pick<
  IAutoMovieModelDeclaration<AutoMovieArchetypeKendoArmour.Affordance>,
  "parts" | "connections" | "sites"
>;

/** A piece of kendo armour, each kind in the frame of the region that wears it. */
export function declareKendoArmour(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeKendoArmour.Dimension,
    { kind: AutoMovieArchetypeKendoArmour.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKendoArmour.Affordance,
  AutoMovieArchetypeKendoArmour.Dimension
> {
  const { width, height, depth, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeKendoArmour.Dimension, number>
  >;
  const { kind } = dimensions.choices;
  const pad: number = KENDO_ARMOUR_PAD;
  const indigo: string = "#27304a";
  const flaps = [
    { name: "leftFlap", x: width / 3 },
    { name: "middleFlap", x: 0 },
    { name: "rightFlap", x: -width / 3 },
  ] as const;
  const built: Readonly<Record<AutoMovieArchetypeKendoArmour.Kind, Built>> = {
    // A shell round the head, the grille before the face, the side and back
    // flaps over the shoulders and the throat flap under the grille.
    men: {
      parts: [
        {
          id: "shell",
          color: indigo,
          shape: { type: "sphere", radius: width / 2 },
        },
        {
          id: "grille",
          color: "#a7abb0",
          shape: {
            type: "box",
            width: 0.8 * width,
            height: 0.5 * height,
            depth: pad,
          },
        },
        {
          id: "flaps",
          color: indigo,
          shape: {
            type: "box",
            width: 1.3 * width,
            height: 0.12 * height,
            depth: 0.8 * depth,
          },
        },
        {
          id: "throatFlap",
          color: indigo,
          shape: {
            type: "box",
            width: 0.4 * width,
            height: 0.3 * height,
            depth: pad,
          },
        },
      ],
      connections: [
        {
          parent: { part: null, offset: { y: height } },
          child: { part: "shell", align: { y: "max" } },
        },
        {
          parent: {
            part: "shell",
            offset: { y: -0.1 * height, z: depth / 2 },
          },
          child: { part: "grille", align: { z: "max" } },
        },
        {
          parent: {
            part: null,
            offset: { y: 0.12 * height, z: -0.1 * depth },
          },
          child: { part: "flaps" },
        },
        {
          parent: { part: null, offset: { z: 0.4 * depth } },
          child: { part: "throatFlap", align: { y: "min" } },
        },
      ],
      sites: [
        {
          id: "wear",
          kind: "socket",
          at: {
            part: "shell",
            align: { y: "max" },
            offset: { y: -pad },
            facing: { out: { x: 0, y: -1, z: 0 } },
          },
        },
        {
          id: "men",
          kind: "surface",
          direction: "normal",
          at: { part: "shell", align: { y: "max" } },
        },
        {
          id: "tsuki",
          kind: "surface",
          direction: "normal",
          at: {
            part: "throatFlap",
            align: { z: "max" },
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
        },
      ],
    },
    // The breastplate stands its depth before the solar plexus; its sides are
    // struck where they turn back toward the flanks.
    do: {
      parts: [
        {
          id: "plate",
          color: "#2b1d1a",
          shape: { type: "box", width, height, depth: pad },
        },
      ],
      connections: [
        {
          parent: { part: null, offset: { z: depth } },
          child: { part: "plate", align: { z: "max" } },
        },
      ],
      sites: [
        {
          id: "wear",
          kind: "socket",
          at: { part: null, facing: { out: { x: 0, y: 0, z: -1 } } },
        },
        ...(
          [
            ["hidariDo", 1],
            ["migiDo", -1],
          ] as const
        ).map(
          ([
            name,
            flank,
          ]): IAutoMovieModelSite<AutoMovieArchetypeKendoArmour.Affordance> => ({
            id: name,
            kind: "surface",
            direction: "normal",
            at: {
              part: "plate",
              align: { z: "max" },
              offset: { x: flank * 0.4 * width, y: -0.2 * height },
              facing: { out: { x: flank, y: 0, z: 1 } },
            },
          }),
        ),
      ],
    },
    // The mitten over the fingers and the cuff along the forearm, the fingers
    // toward +Y and the back of the hand toward -Z.
    kote: {
      parts: [
        {
          id: "mitten",
          color: indigo,
          shape: { type: "box", width, height: 0.45 * height, depth },
        },
        {
          id: "cuff",
          color: "#6d4b2f",
          shape: {
            type: "strut",
            radius: depth / 2,
            from: { part: null },
            to: { part: null, offset: { y: 0.55 * height } },
          },
        },
      ],
      connections: [
        {
          parent: { part: null, offset: { y: height } },
          child: { part: "mitten", align: { y: "max" } },
        },
      ],
      sites: [
        {
          id: "wear",
          kind: "socket",
          at: {
            part: null,
            offset: { y: 0.7 * height, z: pad - depth / 2 },
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
        },
        {
          id: "kote",
          kind: "surface",
          direction: "normal",
          at: {
            part: null,
            offset: { y: 0.3 * height, z: -depth / 2 },
            facing: { out: { x: 0, y: 0, z: -1 } },
          },
        },
      ],
    },
    // The belt across the lower abdomen and three front flaps hung from its
    // middle.
    tare: {
      parts: [
        {
          id: "belt",
          color: indigo,
          shape: { type: "box", width, height: 0.2 * height, depth },
        },
        ...flaps.map(
          ({ name }): IAutoMovieModelElement => ({
            id: name,
            color: indigo,
            shape: { type: "box", width: 0.3 * width, height, depth: pad },
          }),
        ),
      ],
      connections: [
        { parent: { part: null }, child: { part: "belt", align: { z: "min" } } },
        ...flaps.map(
          ({ name, x }): IAutoMovieModelConnection => ({
            parent: { part: "belt", align: { z: "max" }, offset: { x } },
            child: { part: name, align: { y: "max", z: "min" } },
          }),
        ),
      ],
      sites: [
        {
          id: "wear",
          kind: "socket",
          at: { part: null, facing: { out: { x: 0, y: 0, z: -1 } } },
        },
      ],
    },
  };
  return {
    id,
    name: `kendo ${kind}`,
    dimensions,
    ...built[kind],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
