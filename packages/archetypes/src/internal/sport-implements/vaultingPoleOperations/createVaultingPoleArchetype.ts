import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeVaultingPole } from "../../../sport/AutoMovieArchetypeVaultingPole";

/**
 * A vaulting pole: a long, smooth tube a vaulter runs with, plants in the box
 * and swings on.
 */
export function createVaultingPoleArchetype(
  params: AutoMovieArchetypeVaultingPole.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeVaultingPole.Affordance,
  AutoMovieArchetypeVaultingPole.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeVaultingPole.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeVaultingPole.Dimension>(
      "vaultingPole",
      AutoMovieArchetypeVaultingPole.UNITS,
      seed,
      params,
    );
  const series: ICreateSeries =
    draw.model<AutoMovieArchetypeVaultingPole.Series>(
      "series",
      params.series,
      AutoMovieArchetypeVaultingPole.SERIES,
    );
  const d: Record<AutoMovieArchetypeVaultingPole.Dimension, number> = {
    ...draw.dimensions(AutoMovieArchetypeVaultingPole.BANDS),
    length: series.figures.length!,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeVaultingPole.Affordance,
    AutoMovieArchetypeVaultingPole.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "plastic",
    id: params.id,
    name: `vaulting pole, ${series.name} series`,
    draw,
  });
  const length: number = d.length;
  const radius: number = d.diameter / 2;
  const top: number = length - d.hold;

  // The chain: the arc from the plant end to the top hand's band halved
  // while a link is longer than `TOLERANCE`, at most `STAGES` times, the
  // topmost link running on to the pole's top.
  let n: number = 1;
  for (
    let stage: number = 0;
    top / n > AutoMovieArchetypeVaultingPole.TOLERANCE &&
    stage < AutoMovieArchetypeVaultingPole.STAGES;
    stage++
  )
    n *= 2;
  const link: number = top / n;
  const deepest: number = AutoMovieEngineMath.pinnedElasticaCurvature(
    AutoMovieEngineMath.preparePinnedElasticaParameter()(
      AutoMovieArchetypeVaultingPole.BREAK,
    ),
    top,
  );
  function at(k: number): number {
    return k * link;
  }
  for (let k: number = 0; k < n; k++)
    builder.rod(
      `link${k}`,
      radius,
      AutoMovieEngineVector3.create(0, at(k), 0),
      AutoMovieEngineVector3.create(0, k === n - 1 ? length : at(k + 1), 0),
      { color: "#d8c23a" },
    );
  function hinge(k: number): AutoMovieArchetypeVaultingPole.Bend {
    return `bend${k}`;
  }
  for (let k: number = n - 1; k >= 1; k--)
    builder.affordance({
      id: hinge(k),
      kind: "hinge",
      extent: null,
      travel: (deepest * link) / AutoMovieArchetypeUnits.DEGREE,
      reverse: (deepest * link) / AutoMovieArchetypeUnits.DEGREE,
      parts: [`link${k - 1}`],
      ...(k < n - 1 ? { rides: hinge(k + 1) } : {}),
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, at(k), 0),
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
    });
  // The hinge that carries a point of the pole: the one at the top of the
  // link it lies on, none on the topmost.
  function carrier(
    y: number,
  ): AutoMovieArchetypeVaultingPole.Bend | undefined {
    const k: number = Math.floor(y / link);
    return k >= n - 1 ? undefined : hinge(k + 1);
  }
  function rides(y: number): AutoMovieArchetypeVaultingPole.IRidden {
    const by: AutoMovieArchetypeVaultingPole.Bend | undefined = carrier(y);
    return by === undefined ? {} : { rides: by };
  }

  // The plant end, facing out of the pole's bottom.
  builder.affordance({
    id: "tip",
    kind: "surface",
    materialPart: "link0",
    direction: "along",
    ...rides(0),
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });

  // The two hands' bands near the top, each a handle along the pole taken from -Z.
  function band(
    id: "topGrip" | "lowerGrip" | "shaft",
    middle: number,
    run: number,
  ): void {
    builder.affordance({
      id,
      kind: id === "shaft" ? "bar" : "handle",
      ...(id === "shaft"
        ? {}
        : {
            materialPart: `link${Math.min(n - 1, Math.floor(middle / link))}`,
          }),
      symmetry: "round",
      ...rides(middle),
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, middle, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: id === "shaft" ? "two-hand" : "power",
      aperture: d.diameter,
      length: run,
    });
  }
  band(
    "topGrip",
    top - AutoMovieArchetypeVaultingPole.HAND / 2,
    AutoMovieArchetypeVaultingPole.HAND,
  );
  band(
    "lowerGrip",
    top - d.spacing - AutoMovieArchetypeVaultingPole.HAND / 2,
    AutoMovieArchetypeVaultingPole.HAND,
  );
  band("shaft", length / 2, length);
  return builder.build(d.mass);
}

interface ICreateSeries {
  name: AutoMovieArchetypeVaultingPole.Series | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeVaultingPole.Dimension, number>>
  >;
}
