import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRelation,
  IAutoMovieModelRoundSection,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLaceUpShoe } from "../../models/props/equipment/AutoMovieArchetypeLaceUpShoe";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { LACE_UP_SHOE_COLORS } from "./LACE_UP_SHOE_COLORS";
import { LACE_UP_SHOE_TOE } from "./LACE_UP_SHOE_TOE";
import { drawLaceUpShoe } from "./drawLaceUpShoe";

type Affordance = AutoMovieArchetypeLaceUpShoe.Affordance;
type Scoped = Dimension | IAutoMovieCountedGroup.Index;
type Dimension = AutoMovieArchetypeLaceUpShoe.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** An outline drawn in X and Z and raised along Y. */
const LEVEL = { x: 90 } as const;

/** The shoe's sides, the left at `+X`. */
const SIDES = [
  { side: "left", sign: 1, outer: "max", lace: "leftLaceMouth" },
  { side: "right", sign: -1, outer: "min", lace: "rightLaceMouth" },
] as const;

/**
 * A lace-up shoe with a hollow upper and open eyelets on each side of its
 * tongue, the toe toward `+Z`.
 *
 * The toe is a piece of its own that turns up about the ball's line on the ground,
 * so it stays flat there while the heel rises.
 */
export function createLaceUpShoeArchetype(
  {
    location,
    id,
    rows = 3,
    toeBend = 60,
    colors: chosen,
    ...stated
  }: AutoMovieArchetypeLaceUpShoe.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...LACE_UP_SHOE_COLORS, ...chosen };
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const sole = quantity<Dimension>("soleThickness");
  const wall = quantity<Dimension>("wall");
  const collar = quantity<Dimension>("collarHeight");
  const instep = quantity<Dimension>("instepHeight");
  const heelDepth = quantity<Dimension>("heelDepth");
  const ball = quantity<Dimension>("ball");
  const vamp = quantity<Dimension>("vamp");
  const railHeight = quantity<Dimension>("railHeight");
  const tongueLength = quantity<Dimension>("tongueLength");
  const bore = quantity<Dimension>("eyeletBore");
  const wire = quantity<Dimension>("eyeletWire");
  const pitch = quantity<Dimension>("eyeletPitch");
  const halfWidth = scaled<Dimension>(0.5, width);
  const halfHeel = scaled<Dimension>(0.5, quantity<Dimension>("heelWidth"));
  const halfLength = scaled<Dimension>(0.5, length);
  const toeDepth = difference<Dimension>(halfLength, ball);
  const heelLine = difference<Dimension>(heelDepth, halfLength);
  const eyeletY = sum<Dimension>(collar, railHeight);
  const rear = scaled<Dimension>(-1, quantity<Dimension>("eyeletBack"));
  const row = scaled<Dimension>(difference<never>(rows, 1), pitch);
  // The foot goes in between the heel's wall and the tongue's rear end.
  const throat = difference<Dimension>(
    sum<Dimension>(vamp, wall),
    tongueLength,
  );
  const heelInside = difference<Dimension>(wall, halfLength);
  /** The heel's round, from the right side to the left. */
  const heel = {
    center: { x: 0, y: heelLine },
    radii: { x: halfHeel, y: heelDepth },
    from: 180,
    to: 360,
    segments: 12,
  } as const;
  /** The upper's height above the sole at a share of the toe's depth. */
  const rise = (ahead: number): Bind =>
    sum<Dimension>(
      difference<Dimension>(instep, sole),
      scaled<Dimension>(
        ahead,
        difference<Dimension>(quantity<Dimension>("toeHeight"), instep),
      ),
    );
  /** One arched section across the upper; its own `+Y` runs back to the heel. */
  const arch = (
    z: Bind,
    half: Bind,
    ahead: number,
    inner: boolean,
  ): Node<IAutoMovieModelRoundSection> => {
    const high: Bind = rise(ahead);
    return {
      y: scaled<Dimension>(-1, z),
      radius: inner
        ? {
            x: difference<Dimension>(half, wall),
            z: difference<Dimension>(high, wall),
          }
        : { x: half, z: high },
      arc: { from: 0, to: 180 },
      segments: 12,
    };
  };
  const toward = (ahead: number): Bind =>
    sum<Dimension>(ball, scaled<Dimension>(ahead, toeDepth));
  const vault = (inner: boolean): Node<IAutoMovieModelRoundSection>[] =>
    LACE_UP_SHOE_TOE.map(({ ahead, half }) =>
      arch(toward(ahead), quantity<Dimension>(half), ahead, inner),
    ).reverse();
  /** The upper over the ball, behind the toe's. */
  const cover = (inner: boolean): Node<IAutoMovieModelRoundSection>[] => [
    arch(ball, halfWidth, 0, inner),
    arch(vamp, halfWidth, 0, inner),
  ];
  const eyelets = SIDES.map(({ side, sign, outer }) => {
    const z = sum<Scoped>(rear, scaled<Scoped>({ dimension: "{row.previous}" }, pitch));
    return {
      id: `${side}-eyelet-{row}`,
      centre: {
        x: scaled<Dimension>(sign, quantity<Dimension>("eyeletReach")),
        y: eyeletY,
        z,
      },
      end: {
        x: scaled<Dimension>(sign, quantity<Dimension>("railReach")),
        y: eyeletY,
        z,
      },
      sign,
      outer,
    };
  });
  const uprights = [
    { id: "heel-counter", run: [heel] },
    {
      id: "left-quarter",
      run: [
        { x: halfHeel, y: heelLine },
        { x: halfWidth, y: vamp },
      ],
    },
    {
      id: "right-quarter",
      run: [
        { x: scaled<Dimension>(-1, halfWidth), y: vamp },
        { x: scaled<Dimension>(-1, halfHeel), y: heelLine },
      ],
    },
  ];
  const count = {
    name: "rows", value: rows, least: 1, most: MOST_COPIES,
    reason: "The lace runs through a pair of eyelets.",
  };
  const draw = drawLaceUpShoe(stated, count, seed);
  return {
    type: "model",
    location,
    id: id ?? "laceUpShoe",
    name: "lace-up shoe",
    draw,
    parts: [
      {
        id: "sole",
        shape: {
          type: "extrusion",
          depth: sole,
          outer: [
            heel,
            { x: halfWidth, y: vamp },
            { x: halfWidth, y: ball },
            { x: scaled<Dimension>(-1, halfWidth), y: ball },
            { x: scaled<Dimension>(-1, halfWidth), y: vamp },
          ],
        },
        color: colors.sole,
        surface: "sole",
      },
      {
        id: "toe-sole",
        shape: {
          type: "extrusion",
          depth: sole,
          outer: [
            {
              center: { x: 0, y: ball },
              radii: { x: halfWidth, y: toeDepth },
              from: 0,
              to: 180,
              segments: 12,
            },
          ],
        },
        color: colors.sole,
        surface: "sole",
      },
      {
        id: "ball-upper",
        shape: { type: "loft", outer: cover(false), inner: cover(true) },
        color: colors.upper,
      },
      {
        id: "toe-upper",
        shape: { type: "loft", outer: vault(false), inner: vault(true) },
        color: colors.upper,
      },
      {
        id: "toe-cap",
        shape: {
          type: "loft",
          outer: [
            arch(halfLength, scaled<Dimension>(0.5, quantity<Dimension>("tipWidth")), 1, false),
            vault(false)[0]!,
          ],
        },
        color: colors.upper,
      },
      ...uprights.map(
        ({ id: name, run }): Node<IAutoMovieModelElement> => ({
          id: name,
          shape: {
            type: "extrusion",
            depth: difference<Dimension>(collar, sole),
            outer: run,
            wall: { thickness: wall, open: true },
          },
          color: colors.upper,
        }),
      ),
      {
        id: "tongue",
        shape: {
          type: "box",
          width: quantity<Dimension>("tongueWidth"),
          height: quantity<Dimension>("tongueThickness"),
          depth: tongueLength,
        },
        color: colors.tongue,
      },
    ],
    connections: [
      ...["sole", "toe-sole"].map(
        (part): Node<IAutoMovieModelConnection> => ({
          parent: { part: null, offset: { y: scaled<Dimension>(0.5, sole) }, turn: LEVEL },
          child: { part },
        }),
      ),
      ...["ball-upper", "toe-upper", "toe-cap"].map(
        (part): Node<IAutoMovieModelConnection> => ({
          parent: { part: null, offset: { y: sole }, turn: { x: -90 } },
          child: { part },
        }),
      ),
      ...uprights.map(
        ({ id: part }): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: null,
            offset: { y: scaled<Dimension>(0.5, sum<Dimension>(collar, sole)) },
            turn: LEVEL,
          },
          child: { part },
        }),
      ),
      {
        // The tongue is sewn onto the vamp's rear edge.
        parent: { part: null, offset: { y: instep, z: sum<Dimension>(vamp, wall) } },
        child: { part: "tongue", align: { y: "min", z: "max" } },
      },
    ],
    joints: [
      {
        id: "toes",
        kind: "hinge",
        at: {
          part: null,
          offset: { z: ball },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: toeBend,
        carries: ["toe-sole", "toe-upper", "toe-cap"],
      },
    ],
    sites: touching([
      {
        id: "wear",
        at: {
          part: null,
          offset: {
            y: sole,
            z: sum<Dimension>(heelInside, quantity<Dimension>("heelSeat")),
          },
        },
      },
      {
        id: "mouth",
        at: {
          part: null,
          offset: { y: collar, z: scaled<Dimension>(0.5, sum<Dimension>(heelInside, throat)) },
        },
        width: scaled<Dimension>(2, difference<Dimension>(halfHeel, wall)),
        height: difference<Dimension>(throat, heelInside),
      },
    ]),
    groups: [{
      count,
      index: "row",
      first: 1,
      atFirst: {
        parts: [
          ...SIDES.map(
            ({ side }): Node<IAutoMovieModelElement> => ({
              id: `${side}-lace-rail`,
              shape: {
                type: "box",
                width: quantity<Dimension>("railWidth"),
                height: railHeight,
                depth: sum<Dimension>(row, quantity<Dimension>("railEnds")),
              },
              color: colors.upper,
            }),
          ),
        ],
        connections: [
          ...SIDES.map(
            ({ side, sign }): Node<IAutoMovieModelConnection> => ({
              parent: {
                part: null,
                offset: {
                  x: scaled<Dimension>(sign, quantity<Dimension>("railReach")),
                  y: collar,
                  z: sum<Dimension>(rear, scaled<Dimension>(0.5, row)),
                },
              },
              child: { part: `${side}-lace-rail`, align: { y: "min" } },
            }),
          ),
        ],
        sites: touching([
          ...SIDES.map(
            ({ side, lace }): Node<IAutoMovieModelSite<Affordance>> => ({
              id: lace,
              at: { part: `${side}-eyelet-1`, offset: { y: wire } },
              radius: bore,
            }),
          ),
        ]),
        rig: { symmetries: sidesAlike([["leftLaceMouth", "rightLaceMouth"]]) },
      },
      each: {
        parts: eyelets.flatMap(
            ({ id: name, end, sign, outer }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Scoped>[] => [
              {
                id: `${name}-tab`,
                shape: {
                  type: "strut",
                  section: {
                    width: quantity<Dimension>("tabWidth"),
                    depth: sum<Dimension>(scaled<Dimension>(2, bore), scaled<Dimension>(4, wire)),
                  },
                  // The tab ends in the middle of the wire.
                  from: {
                    part: name,
                    align: { x: outer },
                    offset: { x: scaled<Dimension>(scaled<never>(-1.5, sign), wire) },
                  },
                  to: { part: null, offset: end },
                },
                color: colors.upper,
              },
              {
                id: name,
                shape: {
                  type: "torus",
                  radius: sum<Dimension>(bore, wire),
                  tube: wire,
                  segments: 12,
                  radii: "face",
                  round: true,
                },
                color: colors.eyelets,
                surface: "steel",
              },
            ],
          ),
        connections: eyelets.map(
            ({ id: part, centre }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Scoped> => ({
              parent: { part: null, offset: centre },
              child: { part },
            }),
          ),
        relations: [
          ...eyelets.map(
            ({ id: name }): Node<IAutoMovieModelRelation<Affordance>> => ({
              type: "apart",
              things: [name],
              from: ["tongue"],
            }),
          ),
        ],
        fits: eyelets.flatMap(({ id: name, sign }) => [
          { parts: [name, `${name}-tab`], depth: scaled(1.5, wire) },
          {
            parts: [`${sign === 1 ? "left" : "right"}-lace-rail`, `${name}-tab`],
            depth: scaled(0.5, quantity<Dimension>("railWidth")),
          },
        ]),
      },
    }],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "soft",
    },
  };
}
