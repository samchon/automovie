import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { cordOf } from "../yielding-parts/cordOf";
import { SUSPENDED_COLORS } from "./SUSPENDED_COLORS";

/**
 * Two wooden rings on straps and cables, each swinging every way from a frame's
 * beam, which four cables hold to the floor.
 *
 * Strap and cable are straight, as a gymnast's weight holds them. A strap of measured
 * matter goes slack as its ring is lifted toward the cable's end.
 */
export function declareStillRings(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStillRings.Dimension>,
  params: Pick<AutoMovieArchetypeStillRings.IParams, "location" | "id" | "webbing" | "colors">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStillRings.Affordance,
  AutoMovieArchetypeStillRings.Dimension
> {
  const colors = { ...SUSPENDED_COLORS.stillRings, ...params.colors };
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
  const pivot = {
    operator: "+",
    left: innerHeight,
    right: suspension,
  } as const;
  const tube = { operator: "*", left: 0.5, right: diameter } as const;
  const bore = { operator: "*", left: 0.5, right: opening } as const;
  const radius = { operator: "+", left: bore, right: tube } as const;
  const outer = { operator: "+", left: bore, right: diameter } as const;
  const inner = { operator: "*", left: -1, right: bore } as const;
  const apart = { operator: "*", left: 0.5, right: spacing } as const;
  const hung = { operator: "*", left: -1, right: radius } as const;
  const footHeight = quantity<AutoMovieArchetypeStillRings.Dimension>(
    "footHeight",
  );
  const cable = scaled(
    0.5,
    quantity<AutoMovieArchetypeStillRings.Dimension>("cable"),
  );
  const post = quantity<AutoMovieArchetypeStillRings.Dimension>("post");
  const brace = scaled(
    0.5,
    quantity<AutoMovieArchetypeStillRings.Dimension>("brace"),
  );
  const guy = scaled(
    0.5,
    quantity<AutoMovieArchetypeStillRings.Dimension>("guyDiameter"),
  );
  const guyDepth = quantity<AutoMovieArchetypeStillRings.Dimension>("guyDepth");
  const slack: boolean = params.webbing !== undefined;
  const sections: number = 12;
  const posts = [
    { name: "left", end: "max", side: 1 },
    { name: "right", end: "min", side: -1 },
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
        color: colors.frame,
        shape: {
          type: "box", width: quantity("beamLength"), height: quantity("beamHeight"), depth: quantity("beamDepth"),
        },
      },
      ...posts.flatMap((
        { name },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStillRings.Dimension>[] => [
        {
          id: `${name}-post`,
          color: colors.frame,
          shape: { type: "box", width: post, height: { operator: "-", left: pivot, right: footHeight }, depth: post },
        },
        {
          id: `${name}-foot`,
          color: colors.feet,
          shape: { type: "box", width: quantity("footWidth"), height: footHeight, depth: quantity("footDepth") },
        },
        ...[-1, 1].map(
          (
            side: number,
          ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStillRings.Dimension> => ({
            id: `${name}-brace-${side}`,
            color: colors.frame,
            shape: {
              type: "strut",
              radius: brace,
              from: {
                part: `${name}-foot`,
                align: { y: "max" },
                offset: { z: scaled(side, quantity("braceReach")) },
              },
              to: {
                part: `${name}-post`,
                align: { y: "min" },
                offset: { y: quantity("braceHeight") },
              },
            },
          }),
        ),
      ]),
      ...rings.flatMap((
        { name, x },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStillRings.Dimension>[] => [
        {
          id: `${name}-cable`,
          mass: cableMass,
          color: colors.cables,
          shape: {
            type: "strut",
            radius: cable,
            from: { part: `${name}-strap`, align: { y: "max" } },
            to: { part: "beam", align: { y: "min" }, offset: { x } },
          },
        },
        {
          id: `${name}-strap`,
          mass: strapMass,
          color: colors.straps,
          shape: slack
            ? {
                type: "path",
                points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: strapLength, z: 0 }],
                section: {
                  width: strapWidth,
                  thickness: quantity("strapThickness"),
                  across: { x: 1, y: 0, z: 0 },
                },
              }
            : {
                type: "box",
                width: strapWidth,
                height: strapLength,
                depth: quantity("strapThickness"),
              },
          ...cordOf(params.webbing, [`${name}StrapTop`, `${name}StrapFoot`]),
        },
        {
          id: `${name}-ring`,
          mass: ringMass,
          color: colors.rings,
          shape: {
            type: "torus",
            radius,
            tube,
            sides: 8,
            segments: sections,
            // The first section lies level at the bottom, where a hand holds it.
            arc: { from: difference<never>(270, quotient<never>(180, sections)), to: difference<never>(630, quotient<never>(180, sections)) },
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
      ...posts.flatMap((
        { name, end },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeStillRings.Dimension>[] => [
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
      ...rings.flatMap((
        { name, x },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeStillRings.Dimension>[] => [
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
    fits: posts.flatMap(({ name }) => [
      { parts: [`${name}-post`, `${name}-brace--1`, `${name}-brace-1`], depth: scaled(0.5, post) },
      { parts: [`${name}-foot`, `${name}-brace--1`, `${name}-brace-1`], depth: brace },
    ]),
    lines: posts.flatMap(({ name, end, side }) =>
      ([["front", 1], ["back", -1]] as const).map(
        (
          [way, ahead],
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelLine, AutoMovieArchetypeStillRings.Dimension> => ({
          id: `${name}-guy-${way}`,
          color: colors.guys,
          radius: guy,
          from: { part: "beam", align: { x: end, y: "max" } },
          to: {
            part: null,
            offset: { x: scaled(scaled<AutoMovieArchetypeStillRings.Dimension>(side, 0.5), quantity("guySpan")), y: guy, z: scaled(scaled<AutoMovieArchetypeStillRings.Dimension>(ahead, 0.5), guyDepth) },
          },
        }),
      )),
    joints: rings.flatMap(({ name, x }) =>
      ([
        { id: `${name}Pivot`, out: { x: 1, y: 0, z: 0 }, travel: quantity<AutoMovieArchetypeStillRings.Dimension>("swing"), rides: null },
        { id: `${name}Sway`, out: { x: 0, y: 0, z: 1 }, travel: quantity<AutoMovieArchetypeStillRings.Dimension>("sway"), rides: `${name}Pivot` },
        { id: `${name}Twist`, out: { x: 0, y: 1, z: 0 }, travel: 180, rides: `${name}Sway` },
      ] as const).map(
        (
          { id, out, travel, rides },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<AutoMovieArchetypeStillRings.Affordance>, AutoMovieArchetypeStillRings.Dimension> => ({
          id,
          kind: "hinge",
          at: {
            part: "beam",
            align: { y: "min" },
            offset: { x },
            facing: { out, along: out.z === 1 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: 1 } },
          },
          travel,
          reverse: travel,
          carries:
            id === `${name}Twist`
              ? [`${name}-cable`, `${name}-strap`, ...(slack ? [] : [`${name}-ring`])]
              : [],
          rides,
        }),
      )).concat(slack ? rings.map(({ name, x }) => ({
        // The ring goes up along its cable's line while the strap folds.
        id: `${name}Lift` as const,
        kind: "slider" as const,
        at: {
          part: "beam",
          align: { y: "min" as const },
          offset: { x },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: strapLength,
        carries: [`${name}-ring`],
        rides: `${name}Twist` as const,
      })) : []),
    sites: touching([...rings.map(
      ({
        name,
      }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeStillRings.Affordance>, AutoMovieArchetypeStillRings.Dimension> => ({
        id: `${name}Grip`,
        symmetry: "round",
        // On the bottom section, whose straight run gives the grip's length.
        at: { part: `${name}-ring`, offset: { z: hung }, turn: { x: 90 } },
        aperture: diameter,
      }),
    ), ...(slack ? rings.flatMap(({ name }) => [
      {
        id: `${name}StrapTop` as const,
        at: { part: `${name}-cable`, align: { y: "min" as const } },
      },
      {
        id: `${name}StrapFoot` as const,
        at: { part: `${name}-ring`, offset: { z: outer }, turn: { x: 90 } },
      },
    ]) : [])]),
    physics: { mass, material: "steel" },
  };
}
