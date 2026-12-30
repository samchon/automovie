import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { QUADRUPED_RUMP_LEAN } from "../animal-parts/QUADRUPED_RUMP_LEAN";
import { pointAgainst } from "../animal-parts/pointAgainst";
import { turnAgainst } from "../animal-parts/turnAgainst";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { jointedRods } from "../part-templates/jointedRods";
import type { ITackBearer } from "./ITackBearer";
import { declareBarrelBand } from "./declareBarrelBand";
import { placeAtMouth } from "./placeAtMouth";
import { placeOnBack } from "./placeOnBack";
import { placeOnBone } from "./placeOnBone";
import { roundHalfEllipse } from "./roundHalfEllipse";

type Measure = IStandingBodies.Measure;
type Point = IStandingBodies.Point;

/**
 * A driving harness: the breast collar with its neck strap, the driving saddle with its girth,
 * terrets and tugs, the breeching on its hip straps, and the bridle with blinkers and a bit.
 *
 * It is drawn and weighs nothing beside the animal, whose whole mass includes it.
 */
export function declareHarnessFitting(
  bearer: ITackBearer,
  harness: AutoMovieArchetypeEquid.IHarness,
): IQuadrupedFitting {
  const { figure, fit } = bearer;
  const { strap, pad, terret, ring, blinker, breechingDrop } = harness;
  const own = fit.harness;
  const { across, along, axis, trunk, rump } = figure.barrel;
  const [humerus] = figure.fore.bars;
  const shoulders: Measure = M.times(0.5, trunk);
  const height: Measure = figure.fore.height;
  /** The elbows, behind which the breast collar ends. */
  const elbows: Measure = M.plus(shoulders, M.times(humerus.length, M.sine(humerus.lean)));
  const wide: Measure = M.plus(across, strap);
  const beside: Measure = M.plus(figure.head.radius, strap);
  const looks = { material: "leather", weight: { type: "drawing" } } as const;
  const ball = (
    at: Point,
    radius: Measure,
    material: string = "steel",
  ): IStandingBodies.IWeighed => ({
    shape: { type: "sphere", radius },
    at,
    ...looks,
    material,
  });
  const point = (at: Point, turn?: IStandingBodies.ITurns): IStandingBodies.ISite => ({
    at,
    ...(turn !== undefined ? { turn } : {}),
    holds: {},
    surface: { type: "point" },
  });
  const plumb = turnAgainst(figure.head.lean);

  // The collar goes round the chest at the height of the shoulder joints.
  const chest: readonly Point[] = roundHalfEllipse(wide, M.plus(along, strap)).map(
    ([aside, out]) => [aside, height, M.plus(shoulders, out)],
  );
  const crest: Point = placeOnBone(
    figure,
    "neckRoot",
    pointAgainst(M.times(-1, figure.neck.lean), [
      0,
      0,
      M.times(-1, M.plus(figure.neck.radius, strap)),
    ]),
  );
  /** Degrees round the chest from its side to the neck strap. */
  const branch: Measure = M.times(180, own.neckStrap);
  const sides = ([["left", 1], ["right", -1]] as const).map(([side, sign]) => {
    const fast: Point = [
      M.times(sign, M.times(M.cosine(branch), wide)),
      height,
      M.plus(shoulders, M.times(M.sine(branch), M.plus(along, strap))),
    ];
    const bit: Point = placeAtMouth(bearer, M.times(sign, beside)).head;
    const cheek: Point = [M.times(sign, beside), 0, 0];
    const middle = (share: number, from: Point, to: Point): Point =>
      [0, 1, 2].map((k) =>
        M.plus(M.times(M.less(1, share), from[k]!), M.times(share, to[k]!)),
      ) as unknown as Point;
    const [x, y, z] = middle(blinker.along, cheek, bit);
    return {
      side,
      sign,
      fast,
      bit,
      cheek,
      end: [M.times(sign, wide), height, elbows] as Point,
      ring: middle(0.5, fast, crest),
      terret: placeOnBack(figure, M.times(sign, terret.x), terret.rise, 0),
      blinker: [M.plus(x, M.times(sign, M.plus(strap, M.times(0.5, own.blinker)))), y, z] as Point,
    };
  });
  const each = <T>(
    read: (side: (typeof sides)[number]) => Readonly<Record<string, T>>,
  ): Readonly<Record<string, T>> => Object.assign({}, ...sides.map(read));
  const rump0 = (at: Point): Point => pointAgainst(QUADRUPED_RUMP_LEAN, at);

  return {
    on: {
      trunk: {
        solidGroups: [
          ...declareBarrelBand(figure, {
            name: "girth",
            along: figure.saddle,
            course: { aboveFlank: own.girth },
            width: M.times(2, strap),
            thickness: M.times(2, strap),
          }),
          ...declareBarrelBand(figure, {
            name: "hipStrap",
            along: M.times(-0.5, trunk),
            course: "back",
            width: M.times(2, strap),
            thickness: M.times(2, strap),
          }),
        ],
        solids: {
          drivingPad: {
            shape: { type: "box", width: pad.width, height: pad.thickness, depth: pad.length },
            at: placeOnBack(figure, 0, M.times(0.5, pad.thickness), 0),
            ...looks,
          },
          ...jointedRods(
            "backstrap",
            [
              [0, M.plus(figure.back, strap), M.times(-0.5, trunk)],
              placeOnBack(figure, 0, strap, M.times(-0.5, pad.length)),
            ],
            strap,
            "leather",
          ),
          ...jointedRods("collar", chest, strap, "leather"),
          ...each(({ side, fast, end, sign, ring: loop, terret: eye }) => ({
            ...jointedRods(
              `${side}Trace`,
              [end, sign > 0 ? chest[0]! : chest[chest.length - 1]!],
              strap,
              "leather",
            ),
            ...jointedRods(`${side}NeckStrap`, [fast, crest], strap, "leather"),
            [`${side}DraftRing`]: ball(end, ring),
            [`${side}CollarRing`]: ball(loop, ring),
            [`${side}TerretRing`]: ball(eye, ring),
            [`${side}TugLoop`]: ball(
              [M.times(sign, wide), axis, figure.saddle],
              M.times(own.tug, ring),
              "leather",
            ),
          })),
        },
        sites: {
          hitch: point([0, axis, figure.saddle]),
          withers: point([0, figure.withers, shoulders]),
          ...each(({ side, sign, end, ring: loop, terret: eye }) => ({
            [`${side}Draft`]: point(end),
            [`${side}Ring`]: point(loop),
            [`${side}Terret`]: point(eye),
            [`${side}Tug`]: point([M.times(sign, across), axis, figure.saddle]),
          })),
        },
      },
      hindquarters: {
        solids: jointedRods(
          "breeching",
          roundHalfEllipse(wide, M.plus(rump, strap)).map(([aside, out]) =>
            rump0([aside, M.times(-1, breechingDrop), M.times(-1, out)]),
          ),
          strap,
          "leather",
        ),
        sites: {
          buttock: point([0, rump, 0], turnAgainst(QUADRUPED_RUMP_LEAN)),
        },
      },
      head: {
        solids: {
          ...jointedRods(
            "crown",
            roundHalfEllipse(beside, beside).map(([aside, out]) => [
              aside,
              0,
              M.times(-1, out),
            ]),
            strap,
            "leather",
          ),
          ...jointedRods("bit", sides.map(({ bit }) => bit), M.times(own.bit, ring), "steel"),
          ...each(({ side, bit, cheek, blinker: at }) => ({
            ...jointedRods(`${side}Cheek`, [cheek, bit], strap, "leather"),
            [`${side}BitRing`]: ball(bit, ring),
            [`${side}Blinker`]: {
              shape: {
                type: "box",
                width: own.blinker,
                height: blinker.height,
                depth: blinker.length,
              },
              at,
              turn: plumb,
              ...looks,
            },
          })),
        },
        sites: each(({ side, bit }) => ({ [`${side}Bit`]: point(bit, plumb) })),
      },
    },
  };
}
