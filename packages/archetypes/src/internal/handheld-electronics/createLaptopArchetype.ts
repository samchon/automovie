import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";
import type { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import { declareLaptop } from "./declareLaptop";
import { drawKeyboardHardware } from "./drawKeyboardHardware";

/**
 * A laptop standing open, whose lid turns on the deck's rear edge until it lies
 * on the keys. A palm rest strip in front of the keys carries the trackpad and
 * the left palm rest.
 */
export function createLaptopArchetype(
  params: AutoMovieArchetypeLaptop.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLaptop.Affordance,
  AutoMovieArchetypeLaptop.Dimension
> {
  const palmRest = params.palmRest;
  const header = {
    type: "model",
    id: params.id ?? "keyboard",
    location: params.location,
    draw: drawKeyboardHardware("laptop", params, seed),
  } as const;
  const laptop = declareLaptop(header, palmRest?.depth);
  return {
    ...laptop,
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: {
          part: "base",
          align: { y: "max", z: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: { dimension: "opening" },
        carries: ["lid"],
      },
      ...(laptop.joints ?? []),
    ],
    sites: [
      ...(laptop.sites ?? []),
      ...(palmRest === undefined ? [] : declarePalmRestSites(palmRest)),
    ],
  };
}

/** The left palm rest and the centred trackpad on the strip in front of the keys. */
function declarePalmRestSites(
  palmRest: AutoMovieArchetypeLaptop.IPalmRest,
): readonly IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<"palmRestSteady" | "trackpad">,
  AutoMovieArchetypeLaptop.Dimension
>[] {
  const width = { dimension: "width" } as const;
  const margin = { dimension: "margin" } as const;
  const stripCentre = {
    operator: "-",
    left: {
      operator: "*",
      left: -0.5,
      right: palmRest.depth,
    },
    right: margin,
  } as const;
  const palmWidth = {
    operator: "*",
    left: 0.5,
    right: {
      operator: "-",
      left: {
        operator: "-",
        left: width,
        right: { operator: "*", left: 2, right: margin },
      },
      right: palmRest.trackpadWidth,
    },
  } as const;
  const palmOffset = {
    operator: "+",
    left: { operator: "*", left: 0.5, right: margin },
    right: {
      operator: "*",
      left: 0.25,
      right: {
        operator: "-",
        left: width,
        right: palmRest.trackpadWidth,
      },
    },
  } as const;
  return [
    {
      id: "palmRestSteady",
      kind: "surface",
      at: {
        part: "base",
        align: { x: "min", y: "max", z: "max" },
        offset: { x: palmOffset, z: stripCentre },
      },
      width: palmWidth,
      depth: palmRest.depth,
    },
    {
      id: "trackpad",
      kind: "surface",
      at: {
        part: "base",
        align: { y: "max", z: "max" },
        offset: { z: stripCentre },
      },
      width: palmRest.trackpadWidth,
      depth: palmRest.trackpadDepth,
    },
  ];
}
