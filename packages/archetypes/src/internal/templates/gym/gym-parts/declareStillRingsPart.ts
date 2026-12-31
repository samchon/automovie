import type { IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeStillRings } from "../../../../templates/gym/AutoMovieArchetypeStillRings";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { STILL_RINGS_BANDS } from "../suspended-apparatus/STILL_RINGS_BANDS";
import { STILL_RINGS_REFERENCE } from "../suspended-apparatus/STILL_RINGS_REFERENCE";
import { SUSPENDED_COLORS } from "../suspended-apparatus/SUSPENDED_COLORS";
import { SUSPENDED_DRESSES } from "../suspended-apparatus/SUSPENDED_DRESSES";

type Measure = IStandingBodies.Measure;

/** Straight sections of a wooden ring. */
const SECTIONS: number = 12;

/**
 * Length of one of them for one of the ring's radius to the middle of a section, twice the
 * tangent of 15 degrees.
 */
const SECTION: Measure = MEASURE.less(4, MEASURE.times(2, MEASURE.root(3)));

const SIDES = [
  { name: "left", side: 1 },
  { name: "right", side: -1 },
] as const;

/**
 * Two wooden rings, each on a strap under a cable, below the beam of a braced frame.
 *
 * Strap and cable are straight, as the weight of a gymnast holds them. Each ring swings, sways
 * and turns about the place where its cable leaves the beam, and four taut cables hold the
 * frame to the floor.
 */
export function declareStillRingsPart(
  input: AutoMovieArchetypeStillRings.IPartParams = {},
): IAutoMoviePartAssembly {
  const rule = (
    dimension:
      | "opening" | "diameter" | "innerHeight" | "suspension" | "spacing" | "strapLength" | "strapWidth",
  ): Measure => bandMiddle(STILL_RINGS_BANDS[dimension]!);
  const {
    opening = rule("opening"),
    diameter = rule("diameter"),
    innerHeight = rule("innerHeight"),
    suspension = rule("suspension"),
    spacing = rule("spacing"),
    strapLength = rule("strapLength"),
    strapWidth = rule("strapWidth"),
    massKg = 147,
    ringKg = 0.3,
    strapKg = 0.15,
    cableKg = 0.3,
    webbing,
    ...size
  } = { ...STILL_RINGS_REFERENCE, ...input };
  const slack: boolean = webbing !== undefined;
  const colors = { ...SUSPENDED_COLORS.stillRings, ...input.colors };
  const dress = (piece: string) => dressOf(SUSPENDED_DRESSES.stillRings, piece);
  const steel = { material: "steel", weight: { type: "allocated" } } as const;
  const pivot: Measure = MEASURE.plus(innerHeight, suspension);
  const head: Measure = MEASURE.plus(pivot, size.beamHeight);
  const tube: Measure = MEASURE.times(0.5, diameter);
  const radius: Measure = MEASURE.plus(MEASURE.times(0.5, opening), tube);
  const middle: Measure = MEASURE.plus(innerHeight, MEASURE.times(0.5, opening));
  const strapFoot: Measure = MEASURE.plus(innerHeight, opening, diameter);
  const strapTop: Measure = MEASURE.plus(strapFoot, strapLength);
  const guy: Measure = MEASURE.times(0.5, size.guyDiameter);

  const frame: Record<string, IStandingBodies.Solid> = {
    beam: {
      ...steel,
      color: colors.frame,
      shape: { type: "box", width: size.beamLength, height: size.beamHeight, depth: size.beamDepth },
      at: [0, MEASURE.plus(pivot, MEASURE.times(0.5, size.beamHeight)), 0],
      drawing: dress("beam"),
    },
  };
  const bodies: Record<string, IStandingBodies.IBody> = {};
  const joints: Record<string, IStandingBodies.IJoint> = {};
  for (const { name, side } of SIDES) {
    // Each post stands under an end of the beam.
    const post: Measure = MEASURE.times(MEASURE.times(0.5, side), MEASURE.less(size.beamLength, size.post));
    frame[`${name}Post`] = {
      ...steel,
      color: colors.frame,
      shape: { type: "box", width: size.post, height: MEASURE.less(pivot, size.footHeight), depth: size.post },
      at: [post, MEASURE.times(0.5, MEASURE.plus(pivot, size.footHeight)), 0],
      drawing: dress(`${name}-post`),
    };
    frame[`${name}Foot`] = {
      ...steel,
      color: colors.feet,
      shape: { type: "box", width: size.footWidth, height: size.footHeight, depth: size.footDepth },
      at: [post, MEASURE.times(0.5, size.footHeight), 0],
      drawing: dress(`${name}-foot`),
    };
    for (const [way, ahead] of [["Front", 1], ["Back", -1]] as const) {
      frame[`${name}${way}Brace`] = {
        ...steel,
        color: colors.frame,
        ...strutBetween(
          [post, size.footHeight, MEASURE.times(ahead, size.braceReach)],
          [post, MEASURE.plus(size.footHeight, size.braceHeight), 0],
          MEASURE.times(0.5, size.brace),
        ),
        drawing: dress(`${name}-brace-${ahead}`),
      };
      frame[`${name}${way}Guy`] = {
        ...steel,
        color: colors.guys,
        ...strutBetween(
          [MEASURE.times(MEASURE.times(0.5, side), size.guySpan), guy, MEASURE.times(MEASURE.times(0.5, ahead), size.guyDepth)],
          // Made fast just under the top of the beam.
          [MEASURE.times(MEASURE.times(0.5, side), size.beamLength), MEASURE.less(head, guy), 0],
          guy,
        ),
      };
    }

    const x: Measure = MEASURE.times(MEASURE.times(0.5, side), spacing);
    const hung: IStandingBodies.Point = [x, pivot, 0];
    const move = (
      parent: string,
      child: string,
      turn: IStandingBodies.Turn,
      travel: Measure,
    ): IStandingBodies.IJoint => ({
      type: "hinge", parent, child, at: hung, turn, range: [MEASURE.times(-1, travel), travel],
    });
    joints[`${name}Pivot`] = move("frame", `${name}Swinging`, PART_FRAMES.Y_TO_POS_X_ROLL, size.swing);
    joints[`${name}Sway`] = move(`${name}Swinging`, `${name}Swaying`, PART_FRAMES.Y_TO_POS_Z, size.sway);
    joints[`${name}Twist`] = move(`${name}Swaying`, `${name}Ring`, PART_FRAMES.IDENTITY, 180);
    bodies[`${name}Swinging`] = {};
    bodies[`${name}Swaying`] = {};
    if (slack) {
      bodies[`${name}Twisted`] = {};
      joints[`${name}Twist`] = move(`${name}Swaying`, `${name}Twisted`, PART_FRAMES.IDENTITY, 180);
      joints[`${name}Lift`] = {
        type: "slide",
        parent: `${name}Twisted`,
        child: `${name}Ring`,
        at: hung,
        turn: PART_FRAMES.IDENTITY,
        range: [0, strapLength],
      };
      bodies[`${name}Twisted`] = {
        solids: {
          cable: {
            material: "steel",
            color: colors.cables,
            weight: { type: "measured", kg: cableKg },
            shape: roundRod(MEASURE.less(pivot, strapTop), MEASURE.times(0.5, size.cable)),
            at: [x, strapTop, 0],
            drawing: dress(`${name}-cable`),
          },
        },
        sites: {
          [`${name}StrapTop`]: { at: [x, strapTop, 0], surface: { type: "point" } },
        },
      };
      bodies[`${name}Ring`] = {
        solids: {
          ring: {
            material: "wood",
            color: colors.rings,
            weight: { type: "measured", kg: ringKg },
            shape: {
              type: "torus",
              radius,
              tube,
              sides: 8,
              segments: SECTIONS,
              arc: { from: MEASURE.less(270, MEASURE.over(180, SECTIONS)), to: MEASURE.less(630, MEASURE.over(180, SECTIONS)) },
              radii: "face",
            },
            at: [x, middle, 0],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            drawing: dress(`${name}-ring`),
          },
        },
        sites: {
          [`${name}Grip`]: {
            at: [x, MEASURE.less(innerHeight, tube), 0],
            surface: { type: "span", length: MEASURE.times(SECTION, radius), radius: tube },
            holds: { turnX: { type: "open" } },
          },
          [`${name}StrapFoot`]: { at: [x, strapFoot, 0], surface: { type: "point" } },
        },
      };
    } else {
      bodies[`${name}Ring`] = {
        solids: {
          cable: {
            material: "steel",
            color: colors.cables,
            weight: { type: "measured", kg: cableKg },
            shape: roundRod(MEASURE.less(pivot, strapTop), MEASURE.times(0.5, size.cable)),
            at: [x, strapTop, 0],
            drawing: dress(`${name}-cable`),
          },
          strap: {
            material: "fabric",
            color: colors.straps,
            weight: { type: "measured", kg: strapKg },
            shape: { type: "box", width: strapWidth, height: strapLength, depth: size.strapThickness },
            at: [x, MEASURE.plus(strapFoot, MEASURE.times(0.5, strapLength)), 0],
            drawing: dress(`${name}-strap`),
          },
          ring: {
            material: "wood",
            color: colors.rings,
            weight: { type: "measured", kg: ringKg },
            shape: {
              type: "torus",
              radius,
              tube,
              sides: 8,
              segments: SECTIONS,
              // The first section lies level at the bottom, where a hand holds it.
              arc: { from: MEASURE.less(270, MEASURE.over(180, SECTIONS)), to: MEASURE.less(630, MEASURE.over(180, SECTIONS)) },
              radii: "face",
            },
            at: [x, middle, 0],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            drawing: dress(`${name}-ring`),
          },
        },
        sites: {
          [`${name}Grip`]: {
            at: [x, MEASURE.less(innerHeight, tube), 0],
            surface: { type: "span", length: MEASURE.times(SECTION, radius), radius: tube },
            holds: { turnX: { type: "open" } },
          },
        },
      };
    }
  }
  const assembly = declareStandingBodies({
    base: "frame",
    bodies: { frame: { solids: frame }, ...bodies },
    joints,
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry(
          [
            ...["Grip", "Pivot", "Sway", "Twist"].map((of) => [`left${of}`, `right${of}`] as const),
            ...(slack ? ([["leftLift", "rightLift"], ["leftStrapTop", "rightStrapTop"], ["leftStrapFoot", "rightStrapFoot"]] as const) : []),
          ],
          SIDES.flatMap(({ name }) => [`${name}Sway`, `${name}Twist`]),
        ),
      ],
    },
  });
  if (webbing === undefined) return assembly;
  const uses: Record<string, IAutoMoviePartUse> = { ...assembly.uses };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = { ...assembly.joins };
  for (const { name, side } of SIDES) {
    const x: Measure = MEASURE.times(MEASURE.times(0.5, side), spacing);
    const strapLeaf = AutoMovieArchetypePart.leaf({
      element: {
        material: "fabric",
        color: colors.straps,
        weight: { type: "measured", kg: strapKg },
        shape: {
          type: "path",
          points: [{ x, y: strapFoot, z: 0 }, { x, y: strapTop, z: 0 }],
          section: { width: strapWidth, thickness: size.strapThickness, across: { x: 1, y: 0, z: 0 } },
        },
      },
      ports: {
        top: { frame: { type: "turns", xyz: [x, strapTop, 0], turns: [] }, accepts: "base" },
        foot: { frame: { type: "turns", xyz: [x, strapFoot, 0], turns: [] }, accepts: "base" },
      },
      yields: { type: "cord", matter: webbing },
    });
    const key = `${name}-strap`;
    uses[key] = AutoMovieArchetypePart.use(strapLeaf);
    joins[`${name}StrapTop`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(`${name}Twisted`, `${name}StrapTop`),
      AutoMovieArchetypePart.ref(key, "top"),
    );
    joins[`${name}StrapFoot`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(`${name}Ring`, `${name}StrapFoot`),
      AutoMovieArchetypePart.ref(key, "foot"),
    );
  }
  return { ...assembly, uses, joins };
}
