import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntil } from "../rig-ties/shutUntil";
import { HANDGUN_NAMES } from "../stage-mechanisms/HANDGUN_NAMES";
import { declareHandgunHold } from "./declareHandgunHold";
import { declareOpenBarrel } from "./declareOpenBarrel";
import { declarePistolSlide } from "./declarePistolSlide";
import { placeAlongGun } from "./placeAlongGun";

/**
 * A self-loading pistol: the slide over the grip, as long as the pistol and
 * reaching behind the backstrap, with both sights on its top. The barrel lies
 * open under the slide's ejection port once the slide is back, and the magazine
 * draws out of the grip by its base.
 *
 * Its two catches are channels, since neither is drawn: the magazine stays in the
 * grip until its release is pressed, and the raised stop holds a slide that is
 * all the way back. The trigger lets go a striker inside, which is not drawn, so it
 * holds nothing here.
 */
export function declarePistol(
  location: IAutoMovieCompilerLocation | undefined,
  frame: "fullSize" | "compact",
  rounds: IAutoMovieModelDeclaration.IExpression<Dimension> | undefined,
  build: AutoMovieArchetypeHandgun.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeHandgun.Colored, string>>,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHandgun.Affordance, Dimension> {
  const { slide, grip, rail, well } = build;
  const { steel } = colors;
  const width: Quantity = { dimension: "width" };
  const tall: Quantity = {
    operator: "-",
    left: { dimension: "height" },
    right: slide.height,
  };
  const gripDepth: Quantity = { dimension: "gripDepth" };
  const hold = declareHandgunHold(
    tall,
    colors.grip,
    colors.fittings,
    build,
    well,
  );
  const cover = declarePistolSlide(tall, build, steel);
  const breech = difference<Dimension>(slide.face, slide.behind);
  // The magazine's inside, where its rounds lie.
  const inside = scaled<Dimension>(2, sum<Dimension>(well, build.sheet));
  const magazine = { part: "magazine", axes: "model" } as const;
  const loaded: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  >[] =
    rounds === undefined
      ? []
      : [
          {
            id: "rounds",
            color: colors.rounds,
            mass: rounds,
            shape: {
              type: "box",
              width: difference<Dimension>(grip, inside),
              height: difference(tall, scaled<Dimension>(2, build.sheet)),
              depth: difference(gripDepth, inside),
            },
          },
        ];
  return {
    type: "model",
    location,
    id: id ?? frame,
    name: HANDGUN_NAMES[frame],
    draw,
    parts: [
      ...hold.parts,
      {
        // The published height is that with the magazine, which ends flush.
        id: "magazine",
        color: colors.magazine,
        hollow: build.sheet,
        shape: {
          type: "box",
          width: difference<Dimension>(grip, scaled<Dimension>(2, well)),
          height: tall,
          depth: difference(gripDepth, scaled<Dimension>(2, well)),
        },
      },
      ...loaded,
      {
        // The frame ahead of the grip carries the barrel.
        id: "frame",
        color: steel,
        density: build.density,
        shape: {
          type: "box",
          width: grip,
          height: rail.height,
          depth: difference(
            difference({ dimension: "length" }, sum<Dimension>(slide.behind, rail.short)),
            gripDepth,
          ),
        },
      },
      declareOpenBarrel<Dimension>(
        "barrel",
        colors.fittings,
        build.barrel,
        scaled<Dimension>(0.5, build.calibre),
        difference({ dimension: "length" }, slide.face),
      ),
      ...cover.parts,
    ],
    connections: [
      ...hold.connections,
      placeAt<Dimension>("magazine", {
        y: scaled(0.5, tall),
        z: scaled(0.5, gripDepth),
      }),
      ...loaded.map(({ id: part }) => ({
        parent: { part: "magazine" },
        child: { part },
      })),
      placeAt<Dimension>(
        "frame",
        { y: tall, z: gripDepth },
        { y: "max", z: "min" },
      ),
      placeAlongGun<Dimension>(
        "barrel",
        difference({ dimension: "height" }, build.bore),
        breech,
      ),
      ...cover.connections,
    ],
    joints: [
      ...hold.joints,
      {
        id: "slide",
        kind: "slider",
        at: {
          part: "slide",
          align: { x: "center", y: "center", z: "min" },
          offset: { z: slide.pinch },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        aperture: width,
        travel: slide.rack,
        carries: ["slide", "slide-rear", "slide-fore", "breech-block"],
        rides: null,
      },
      {
        // Down the well until its top leaves the grip.
        id: "magazineDrop",
        kind: "slider",
        at: {
          ...magazine,
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
        },
        travel: tall,
        carries: ["magazine", ...loaded.map(({ id: part }) => part)],
        rides: null,
      },
    ],
    sites: touching([
      ...hold.sites,
      {
        id: "sight",
        at: {
          part: "slide",
          align: { y: "max", z: "min" },
          offset: { z: slide.sight },
        },
      },
      {
        id: "frontSight",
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
        id: "mouth",
        at: {
          part: "barrel",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        rides: null,
      },
      {
        id: "chamber",
        at: {
          part: "barrel",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: null,
      },
      {
        // A spent case leaves here once the slide is back.
        id: "ejection",
        at: {
          part: null,
          offset: {
            x: scaled(-0.5, width),
            y: difference({ dimension: "height" }, build.bore),
            z: sum<Dimension>(difference(breech, slide.rack), scaled<Dimension>(0.5, slide.port)),
          },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "magazine",
        at: {
          part: null,
          offset: { z: scaled(0.5, gripDepth) },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ]),
    rig: {
      channels: [releaseChannel("magazineRelease"), releaseChannel("slideStop")],
      couplings: [
        shutUntil<Dimension>("magazineDrop", "magazineRelease", 0),
        {
          type: "sum",
          id: "slideStopCatch",
          terms: [{ coordinate: { of: "slide" }, factor: 1 }],
          range: { least: slide.rack, most: slide.rack },
          while: [
            {
              coordinate: { of: "slide" },
              range: { least: slide.rack, most: slide.rack },
            },
            { coordinate: { of: "slideStop" }, range: { least: 1, most: 1 } },
          ],
        },
      ],
    },
    physics: {
      mass: { operator: "+", left: { dimension: "mass" }, right: rounds ?? 0 },
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Dimension = AutoMovieArchetypeHandgun.Dimension;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
