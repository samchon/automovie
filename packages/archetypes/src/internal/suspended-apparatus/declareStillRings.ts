import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";

/**
 * Two wooden rings on straps and cables, each swinging from a frame's beam. The
 * frame's sizes and the thickness of the cables and straps are authored.
 */
export function declareStillRings(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStillRings.Dimension>,
  params: Pick<AutoMovieArchetypeStillRings.IParams, "location" | "id">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStillRings.Affordance,
  AutoMovieArchetypeStillRings.Dimension
> {
  const diameter = { dimension: "diameter" } as const;
  const innerHeight = { dimension: "innerHeight" } as const;
  const strapLength = { dimension: "strapLength" } as const;
  const strapWidth = { dimension: "strapWidth" } as const;
  const mass = { dimension: "mass" } as const;
  const opening = { dimension: "opening" } as const;
  const spacing = { dimension: "spacing" } as const;
  const suspension = { dimension: "suspension" } as const;
  const ringMass = { dimension: "ringMass" } as const;
  const strapMass = { dimension: "strapMass" } as const;
  const cableMass = { dimension: "cableMass" } as const;
  const pivot = { operator: "+", left: innerHeight, right: suspension } as const;
  const tube = { operator: "*", left: 0.5, right: diameter } as const;
  const bore = { operator: "*", left: 0.5, right: opening } as const;
  const radius = { operator: "+", left: bore, right: tube } as const;
  const outer = { operator: "+", left: bore, right: diameter } as const;
  const inner = { operator: "*", left: -1, right: bore } as const;
  const apart = { operator: "*", left: 0.5, right: spacing } as const;
  const hung = { operator: "*", left: -1, right: radius } as const;
  const footHeight = 0.08;
  const sections: number = 12;
  const posts = [
    { name: "left", end: "max" },
    { name: "right", end: "min" },
  ] as const;
  const rings = [
    { name: "left", x: apart },
    { name: "right", x: { operator: "*", left: -1, right: apart } },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "stillRings",
    name: "still rings",
    draw,
    parts: [
      {
        id: "beam",
        color: "#929ba2",
        shape: { type: "box", width: 3.24, height: 0.1, depth: 0.12 },
      },
      ...posts.flatMap(({ name }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStillRings.Dimension>[] => [
        {
          id: `${name}-post`,
          color: "#929ba2",
          shape: { type: "box", width: 0.1, height: { operator: "-", left: pivot, right: footHeight }, depth: 0.1 },
        },
        {
          id: `${name}-foot`,
          color: "#626d75",
          shape: { type: "box", width: 0.18, height: footHeight, depth: 2.8 },
        },
        ...[-1, 1].map(
          (side: number): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStillRings.Dimension> => ({
            id: `${name}-brace-${side}`,
            color: "#929ba2",
            shape: {
              type: "strut",
              radius: 0.021,
              from: {
                part: `${name}-foot`,
                align: { y: "max" },
                offset: { z: side * 1.3 },
              },
              to: {
                part: `${name}-post`,
                align: { y: "min" },
                offset: { y: 2.3 },
              },
            },
          }),
        ),
      ]),
      ...rings.flatMap(({ name, x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStillRings.Dimension>[] => [
        {
          id: `${name}-cable`,
          mass: cableMass,
          color: "#45474b",
          shape: {
            type: "strut",
            radius: 0.006,
            from: { part: `${name}-strap`, align: { y: "max" } },
            to: { part: "beam", align: { y: "min" }, offset: { x } },
          },
        },
        {
          id: `${name}-strap`,
          mass: strapMass,
          color: "#62646b",
          shape: {
            type: "box",
            width: strapWidth,
            height: strapLength,
            depth: 0.006,
          },
        },
        {
          id: `${name}-ring`,
          mass: ringMass,
          color: "#b58755",
          shape: {
            type: "torus",
            radius,
            tube,
            sides: 8,
            segments: sections,
            // The first section lies level at the bottom, where a hand holds it.
            arc: { from: 270 - 180 / sections, to: 630 - 180 / sections },
            radii: "face",
          },
        },
      ]),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: pivot } },
        child: { part: "beam", align: { y: "min" } },
      },
      ...posts.flatMap(({ name, end }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeStillRings.Dimension>[] => [
        {
          // Each post stands under an end of the beam.
          parent: { part: "beam", align: { x: end, y: "min" } },
          child: { part: `${name}-post`, align: { x: end, y: "max" } },
        },
        {
          parent: { part: `${name}-post`, align: { y: "min" } },
          child: { part: `${name}-foot`, align: { y: "max" } },
        },
      ]),
      ...rings.flatMap(({ name, x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeStillRings.Dimension>[] => [
        {
          parent: {
            part: null,
            offset: { x, y: innerHeight },
            turn: { x: -90 },
          },
          child: { part: `${name}-ring`, offset: { z: inner } },
        },
        {
          parent: {
            part: `${name}-ring`,
            offset: { z: outer },
            turn: { x: 90 },
          },
          child: { part: `${name}-strap`, align: { y: "min" } },
        },
      ]),
    ],
    joints: rings.map(
      ({
        name,
        x,
      }): IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<AutoMovieArchetypeStillRings.Affordance>, AutoMovieArchetypeStillRings.Dimension> => ({
        id: `${name}Pivot`,
        kind: "hinge",
        at: {
          part: "beam",
          align: { y: "min" },
          offset: { x },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: 80,
        reverse: 80,
        carries: [`${name}-cable`, `${name}-strap`, `${name}-ring`],
      }),
    ),
    sites: rings.map(
      ({
        name,
      }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeStillRings.Affordance>, AutoMovieArchetypeStillRings.Dimension> => ({
        id: `${name}Grip`,
        kind: "handle",
        symmetry: "round",
        // On the bottom section, whose straight run gives the grip's length.
        at: { part: `${name}-ring`, offset: { z: hung }, turn: { x: 90 } },
        aperture: diameter,
      }),
    ),
    physics: { mass, material: "steel" },
  };
}
