import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";

/** Constructs the bin archetype from its recipe. */
export namespace AutoMovieArchetypeBin {
  /**
   * A waste container standing on the ground: a two-wheeled bin or a front-load
   * dumpster.
   *
   * Each stands on `y = 0` with its front toward `+Z` and its lid hinged along
   * its back top edge. It is one of its maker's two models read, whole: the
   * model given, or one drawn from the seed. A wheeled bin is its body, its lid
   * and two wheels at its back's foot; `handle` is the bar behind its body by
   * the sheet's difference of total and bin depth, at the bin's height, where
   * it is gripped to tip the bin onto its wheels and haul it. A dumpster is its
   * body, narrower at the base than at the lid, under a lid level at its mean
   * height. `lid` is the lid's hinge on both; it states no travel, since no
   * source read gives how far a lid opens. `front` is the front face a person
   * pushes.
   *
   * A dumpster rests on its steel body: steel on concrete
   * (`AutoMovieArchetypeFriction`).
   *
   * @param params The kind, and the model if the author fixes it.
   * @param seed The seed that draws the model when it is not given; absent, the
   *   kind's first.
   * @returns The container.
   * @throws {AutoMovieArchetypeRefusal} For a model the kind's maker does not
   *   list.
   */
  export function create(
    params: AutoMovieArchetypeBin.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeBin.Affordance,
    AutoMovieArchetypeBin.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBin.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBin.Dimension>(
        "bin",
        AutoMovieArchetypeBin.UNITS,
        seed,
      );
    const kind: AutoMovieArchetypeBin.Kind = params.kind;
    const model: ICreateModel = draw.model<AutoMovieArchetypeBin.Model>(
      "model",
      params.model,
      AutoMovieArchetypeBin.MODELS[kind],
    );
    const read: Readonly<
      Partial<Record<AutoMovieArchetypeBin.Dimension, number>>
    > = model.figures;
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeBin.Affordance,
      AutoMovieArchetypeBin.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: kind === "wheelieBin" ? "plastic" : "steel",
      id: params.id,
      name: `${kind === "wheelieBin" ? "wheelie bin" : "dumpster"} ${model.name}`,
      draw,
    });
    const width: number = read.width!;
    const depth: number = read.depth!;
    const height: number = read.height!;
    const top: number = read.top!;
    const front: number = depth / 2;
    const back: number = -depth / 2;
    let hinge: number;
    if (kind === "wheelieBin") {
      const wheel: number = read.wheel! / 2;
      hinge = top;
      builder.box(
        "body",
        AutoMovieEngineVector3.create(width, height, depth),
        AutoMovieEngineVector3.create(0, height / 2, 0),
        {
          color: "#2f6b3a",
        },
      );
      builder.box(
        "lid",
        AutoMovieEngineVector3.create(width, top - height, depth),
        AutoMovieEngineVector3.create(0, (top + height) / 2, 0),
        { color: "#2f6b3a" },
      );
      for (const [id, sign] of [
        ["wheel-left", 1],
        ["wheel-right", -1],
      ] as const)
        builder.rod(
          id,
          wheel,
          AutoMovieEngineVector3.create((sign * width) / 2, wheel, back),
          AutoMovieEngineVector3.create(
            sign * (width / 2 - ESTIMATES.bar),
            wheel,
            back,
          ),
          { color: "#1d1d1d" },
        );
      const behind: number = front - read.reach!;
      const span: number = read.handle!;
      builder.rod(
        "handle",
        ESTIMATES.bar / 2,
        AutoMovieEngineVector3.create(-span / 2, height, behind),
        AutoMovieEngineVector3.create(span / 2, height, behind),
        { color: "#2f6b3a" },
      );
      builder.affordance({
        id: "handle",
        kind: "bar",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, height, behind),
          AutoMovieEngineVector3.create(0, 0, -1),
          AutoMovieEngineVector3.create(1, 0, 0),
        ),
        extent: null,
        grip: "power",
        length: span,
      });
    } else {
      const base: number = read.reach!;
      const mean: number = (height + top) / 2;
      const body: number = mean - ESTIMATES.lid;
      hinge = mean;
      builder.box(
        "body",
        AutoMovieEngineVector3.create(width, body, base),
        AutoMovieEngineVector3.create(0, body / 2, back + base / 2),
        {
          color: "#2c4f7c",
          surface: "steel",
        },
      );
      builder.box(
        "hopper",
        AutoMovieEngineVector3.create(width, body / 2, depth - base),
        AutoMovieEngineVector3.create(
          0,
          (3 * body) / 4,
          back + base + (depth - base) / 2,
        ),
        { color: "#2c4f7c", surface: "steel" },
      );
      builder.box(
        "lid",
        AutoMovieEngineVector3.create(width, ESTIMATES.lid, depth),
        AutoMovieEngineVector3.create(0, mean - ESTIMATES.lid / 2, 0),
        {
          color: "#1d1d1d",
        },
      );
    }
    builder.affordance({
      id: "lid",
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, hinge, back),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(-1, 0, 0),
      ),
      extent: null,
      parts: ["lid"],
    });
    builder.affordance({
      id: "front",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, height / 2, front),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width,
      depth: height,
    });
    return builder.build(
      read.mass!,
      kind === "dumpster" ? { rests: "steel" } : {},
    );
  }

  /* The bin's companion types and constants. */
  /**
   * The kinds of container:
   *
   * - `wheelieBin`: a two-wheeled bin with a haul handle behind its body.
   * - `dumpster`: a front-load dumpster, narrower at the base than at the lid.
   */
  export type Kind = "wheelieBin" | "dumpster";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["wheelieBin", "dumpster"];

  /**
   * The affordance ids:
   *
   * - `lid`: the lid's hinge along the back top edge, its axis along `-X`.
   * - `front`: the front face, pushed to move the container.
   * - `handle`: a wheeled bin's handle behind its back, a bar.
   */
  export type Affordance = "lid" | "front" | "handle";

  /**
   * The models read, each picked whole:
   *
   * - `240L`, `360L`: SULO's 240 and 360 litre wheeled bins, for the `wheelieBin`
   *   kind.
   * - `2yd`, `3yd`: Wastequip's 2 and 3 cubic yard front-load containers, for the
   *   `dumpster` kind.
   */
  export type Model = "240L" | "360L" | "2yd" | "3yd";

  /**
   * The dimensions, each its model's, metres unless stated: `width`, `depth`
   * and `height`, a wheeled bin's body's or a dumpster's length across the
   * front, depth at the lid and height at the front; `top`, a wheeled bin's
   * height with its lid or a dumpster's height at the back; `reach`, a wheeled
   * bin's depth with its handle or a dumpster's depth at the base; `handle`, a
   * wheeled bin's handle width; `wheel`, a wheeled bin's wheels' diameter;
   * `mass`, kilograms. A dumpster has no `handle` or `wheel`.
   */
  export type Dimension =
    | "width"
    | "depth"
    | "height"
    | "top"
    | "reach"
    | "handle"
    | "wheel"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    depth: "m",
    height: "m",
    top: "m",
    reach: "m",
    handle: "m",
    wheel: "m",
    mass: "kg",
  };

  /** Each kind's models with their figures, its default first. */
  export const MODELS: Readonly<
    Record<
      AutoMovieArchetypeBin.Kind,
      Readonly<
        Partial<
          Record<
            AutoMovieArchetypeBin.Model,
            Readonly<Partial<Record<AutoMovieArchetypeBin.Dimension, number>>>
          >
        >
      >
    >
  > = {
    wheelieBin: {
      "240L": {
        width: 0.585,
        depth: 0.66,
        height: 0.99,
        top: 1.06,
        reach: 0.73,
        handle: 0.4,
        wheel: 0.2,
        mass: 12.5,
      },
      "360L": {
        width: 0.68,
        depth: 0.77,
        height: 1.028,
        top: 1.1,
        reach: 0.848,
        handle: 0.52,
        wheel: 0.25,
        mass: 17,
      },
    },
    dumpster: {
      "2yd": {
        width: (81 + 7 / 8) * AutoMovieArchetypeUnits.INCH,
        depth: (39 + 3 / 4) * AutoMovieArchetypeUnits.INCH,
        height: (40 + 15 / 16) * AutoMovieArchetypeUnits.INCH,
        top: (45 + 1 / 4) * AutoMovieArchetypeUnits.INCH,
        reach: 34 * AutoMovieArchetypeUnits.INCH,
        mass: 505 * AutoMovieArchetypeUnits.POUND,
      },
      "3yd": {
        width: (82 + 7 / 16) * AutoMovieArchetypeUnits.INCH,
        depth: (46 + 3 / 4) * AutoMovieArchetypeUnits.INCH,
        height: (48 + 1 / 2) * AutoMovieArchetypeUnits.INCH,
        top: (52 + 11 / 16) * AutoMovieArchetypeUnits.INCH,
        reach: 42 * AutoMovieArchetypeUnits.INCH,
        mass: 602 * AutoMovieArchetypeUnits.POUND,
      },
    },
  };

  /** The parameters: the kind, and the model if fixed. */
  export type IParams = IWheelieBinParams | IDumpsterParams;

  /** A wheelie bin with one of its litre-rated models. */
  export interface IWheelieBinParams extends ISharedParams {
    /** Selects a two-wheeled kerbside wheelie bin. */
    kind: "wheelieBin";

    /** The litre-rated model; drawn from the seed when absent. */
    model?: "240L" | "360L";
  }

  /** A dumpster with one of its cubic-yard models. */
  export interface IDumpsterParams extends ISharedParams {
    /** Selects a dumpster, the large lidded skip. */
    kind: "dumpster";

    /** The cubic-yard model; drawn from the seed when absent. */
    model?: "2yd" | "3yd";
  }

  /** The parameters both kinds of container share. */
  interface ISharedParams {
    /** Which container. */
    kind: Kind;

    /** Which of the kind's models; drawn from the seed when absent. */
    model?: Model;

    /** The model's id, unique in a scene; `bin` when absent. */
    id?: string;
  }

  interface ICreateModel {
    name: AutoMovieArchetypeBin.Model | undefined;
    figures: Readonly<Partial<Record<AutoMovieArchetypeBin.Dimension, number>>>;
  }
}

/*
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `lid`, a dumpster lid's thickness; `bar`, a
 * handle's and a wheel's width.
 */
const ESTIMATES: Readonly<IEstimates> = {
  lid: 0.03,
  bar: 0.03,
};

interface IEstimates {
  lid: number;
  bar: number;
}
