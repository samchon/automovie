import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelRoundSection,
} from "@automovie/interface";

import type { AutoMovieArchetypeCyclingHelmet } from "../../models/props/equipment/AutoMovieArchetypeCyclingHelmet";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { CYCLING_HELMET_COLORS } from "./CYCLING_HELMET_COLORS";
import { CYCLING_HELMET_SECTORS } from "./CYCLING_HELMET_SECTORS";
import { drawWearable } from "./drawWearable";

/**
 * A cycling helmet with its open rim at Y zero and its front along `+Z`: an oval
 * shell wall under a solid cap whose flat underside rests on the head. The wall
 * and the cap meet at the dome's ring.
 *
 * A hand takes each side wall with its palm on the shell's outside and its
 * fingers up over the dome, as the helmet manuals show both hands putting it on
 * (LS2's motorcycle helmet and an AS/NZ bicycle helmet): `grip` on the right
 * side (-X), `supportGrip` on the left.
 */
export function createCyclingHelmetArchetype(
  { colors: chosen, ...params }: AutoMovieArchetypeCyclingHelmet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCyclingHelmet.Affordance,
  AutoMovieArchetypeCyclingHelmet.Dimension
> {
  const colors = { ...CYCLING_HELMET_COLORS, ...chosen };
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const thickness = quantity<Dimension>("thickness");
  const dome = quantity<Dimension>("domeHeight");
  const domeShare = quantity<Dimension>("domeShare");
  const wall: readonly { y: Amount; share: Amount }[] = [
    { y: 0, share: 1 },
    {
      y: quantity<Dimension>("browHeight"),
      share: quantity<Dimension>("browShare"),
    },
    { y: dome, share: domeShare },
  ];
  const ring = (
    y: Amount,
    share: Amount,
    inner: boolean,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelRoundSection, Dimension> => {
    // The wall is as thick at the front and back as at the sides.
    const radius = (span: Amount): Amount => {
      const outside: Amount = {
        operator: "*",
        left: { operator: "*", left: 0.5, right: share },
        right: span,
      };
      return inner
        ? { operator: "-", left: outside, right: thickness }
        : outside;
    };
    return {
      y,
      radius: { x: radius(width), z: radius(depth) },
      segments: CYCLING_HELMET_SECTORS,
    };
  };
  return {
    type: "model",
    id: params.id ?? "wearable",
    location: params.location,
    name: "helmet",
    draw: drawWearable("helmet", params, seed),
    parts: [
      {
        id: "shell",
        shape: {
          type: "loft",
          outer: [
            ring(dome, domeShare, false),
            ring(height, quantity<Dimension>("topShare"), false),
          ],
        },
        color: colors.shell,
      },
      {
        id: "shell-wall",
        shape: {
          type: "loft",
          outer: wall.map(({ y, share }) => ring(y, share, false)),
          inner: wall.map(({ y, share }) => ring(y, share, true)),
          closed: true,
        },
        color: colors.shell,
      },
    ],
    sites: touching([
      ...(
        [
          { id: "grip", sign: -1 },
          { id: "supportGrip", sign: 1 },
        ] as const
      ).map(
        ({ id, sign }) =>
          ({
            id,
            symmetry: "none",
            at: {
              part: "shell-wall",
              cast: {
                from: {
                  part: null,
                  offset: {
                    y: {
                      operator: "*",
                      left: quantity<Dimension>("holdShare"),
                      right: height,
                    },
                  },
                },
                toward: { x: sign, y: 0, z: 0 },
                stop: "exit",
              },
              axes: "model",
              // Up the wall, to the side's corner of the dome's ring.
              facing: {
                out: { x: sign, y: 0, z: 0 },
                along: {
                  to: {
                    part: null,
                    offset: {
                      x: {
                        operator: "*",
                        left: scaled<Dimension>(sign / 2, domeShare),
                        right: width,
                      },
                      y: dome,
                    },
                  },
                },
              },
            },
            aperture: thickness,
          }) as const,
      ),
      {
        id: "wear",
        at: {
          part: null,
          offset: { y: dome },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    // The hands lie on the wall below the cap, and the head goes in under it.
    relations: [
      {
        type: "apart",
        things: [{ site: "grip" }, { site: "supportGrip" }],
        from: ["shell"],
      },
    ],
    rig: { symmetries: sidesAlike([["supportGrip", "grip"]]) },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
type Dimension = AutoMovieArchetypeCyclingHelmet.Dimension;

type Amount = IAutoMovieModelDeclaration.INode<number, Dimension>;
