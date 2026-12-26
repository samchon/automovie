import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { declareJointedBuild } from "../jointed-legs/declareJointedBuild";
import { drawJointedBodies } from "../jointed-legs/drawJointedBodies";
import { jointedCopies } from "../jointed-legs/jointedCopies";
import { strayRides } from "../jointed-legs/strayRides";
import { INSECT_BANDS } from "./INSECT_BANDS";
import { INSECT_BUILD } from "./INSECT_BUILD";
import { INSECT_COLORS } from "./INSECT_COLORS";
import { INSECT_UNITS } from "./INSECT_UNITS";

/** A standing insect: a jointed body with its wings spread level on hinges. */
export function declareInsect(
  params: AutoMovieArchetypeInsect.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, sizes, build, colors: own, detail, ...fixed } = params;
  const colors: Readonly<Record<string, string>> = { ...INSECT_COLORS, ...own };
  const { wings, ...body } = { ...INSECT_BUILD, ...build };
  const jointed = declareJointedBuild<Dimension, Affordance>(body, { dimension: "length" }, colors);
  const bodyIds: readonly string[] = body.bodies.flatMap((part) =>
    jointedCopies(part).map(({ prefix }) => `${prefix}${part.id}`),
  );
  const flying = wings.map((wing) =>
    declareWings(wing, colors[wing.color] ?? wing.color, bodyIds),
  );
  const model: IAutoMovieModelDeclaration<Affordance, Dimension> = {
    type: "model",
    location,
    id: id ?? "insect",
    name: "insect",
    draw: {
      family: "insect",
      units: INSECT_UNITS,
      seed,
      fixed,
      choices: {
        sizes: specimenChoice<Dimension>(sizes, INSECT_BANDS, INSECT_UNITS),
      },
      constraints: strayRides(body),
    },
    parts: [...jointed.parts, ...flying.flatMap(({ parts }) => parts)],
    connections: [
      ...jointed.connections,
      ...flying.flatMap(({ connections }) => connections),
    ],
    fits: [...jointed.fits, ...flying.flatMap(({ fits }) => fits)],
    joints: [...jointed.joints, ...flying.flatMap(({ joints }) => joints)],
    rig: jointed.rig,
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
  if (detail !== "high") return model;
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: drawJointedBodies<AutoMovieArchetypeInsect.Dimension>(body, { dimension: "length" }),
  });
}
type Dimension = AutoMovieArchetypeInsect.Dimension;
type Affordance = AutoMovieArchetypeInsect.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** A pair of wings, each side's blades under one another on one hinge. */
function declareWings(
  wing: AutoMovieArchetypeInsect.IWings,
  color: string,
  bodyIds: readonly string[],
): {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
  fits: Node<IAutoMovieModelFit>[];
  joints: Node<IAutoMovieModelJoint<Affordance>>[];
} {
  const share = (factor: number) =>
    scaled<Dimension>(factor, { dimension: "length" });
  const [out, up, ahead] = wing.root;
  const parts: Node<IAutoMovieModelElement>[] = [];
  const connections: Node<IAutoMovieModelConnection>[] = [];
  const joints: Node<IAutoMovieModelJoint<Affordance>>[] = [];
  const allBlades: string[] = [];
  for (const [side, x] of SIDES) {
    const names = wing.blades.map((blade) => `${side}${blade.id}`);
    allBlades.push(...names);
    wing.blades.forEach((blade, index) => {
      parts.push({
        id: names[index]!,
        color,
        roughness: 0.8,
        opacity: wing.opacity,
        shape: {
          type: "extrusion",
          outer: blade.outline.map(([across, forward]) => ({
            x: share(x * across),
            y: share(forward),
          })),
          holes: [],
          depth: share(wing.thickness),
        },
      });
      connections.push(
        index === 0
          ? {
              parent: {
                part: null,
                offset: {
                  x: share(x * out),
                  // The outline's `+Y` turns ahead and its depth down from here.
                  y: share(up + 0.5 * wing.thickness),
                  z: share(ahead),
                },
                turn: { x: 90 },
              },
              child: { part: names[index]!, align: { z: "min" } },
            }
          : {
              parent: { part: names[index - 1]!, align: { z: "max" } },
              child: { part: names[index]!, align: { z: "min" } },
            },
      );
    });
    joints.push({
      id: `${side}${wing.id}` as const,
      kind: "hinge",
      at: {
        part: null,
        offset: { x: share(x * out), y: share(up), z: share(ahead) },
        facing: { out: { x: 0, y: x, z: 0 }, along: { x, y: 0, z: 0 } },
      },
      travel: wing.back,
      reverse: wing.ahead,
      carries: names,
      rides: null,
    });
  }
  const fits: Node<IAutoMovieModelFit>[] =
    allBlades.length > 0
      ? [{ parts: [...allBlades, ...bodyIds], depth: share(wing.thickness) }]
      : [];
  return { parts, connections, fits, joints };
}

/** The two sides, left at +X. */
const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;
