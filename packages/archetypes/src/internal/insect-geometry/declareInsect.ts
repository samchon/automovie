import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { ANIMAL_DETAILS } from "../animal-detail/ANIMAL_DETAILS";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { dressModel } from "../detail-forms/dressModel";
import { MODEL_MIRROR } from "../entity-rigs/MODEL_MIRROR";
import { declareJointedBuild } from "../jointed-legs/declareJointedBuild";
import { jointedCopies } from "../jointed-legs/jointedCopies";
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
  const bodyIds: readonly string[] = body.bodies.flatMap((part) =>
    jointedCopies(part).map(({ prefix }) => `${prefix}${part.id}`),
  );
  const flying = wings.map((wing) =>
    declareWings(wing, colors[wing.color] ?? wing.color, bodyIds),
  );
  const jointed = declareJointedBuild<Dimension, Affordance>(
    body,
    { dimension: "length" },
    colors,
    {
      joints: flying.flatMap(({ joints }) => joints),
    },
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
    },
    parts: [...jointed.parts, ...flying.flatMap(({ parts }) => parts)],
    connections: [
      ...jointed.connections,
      ...flying.flatMap(({ connections }) => connections),
    ],
    fits: [...jointed.fits, ...flying.flatMap(({ fits }) => fits)],
    groups: wings.map(({ id, blades }) => ({
      index: "blade",
      count: {
        name: `${id}.blades`, value: blades.length, least: 1,
        reason: "Each wing hinge needs a blade to carry.",
      },
      atFirst: {
        symmetries: {
          [MODEL_MIRROR]: { parts: sidesAlike([[`left${id}`, `right${id}`]])[0]!.parts },
        },
      },
    })),
    joints: jointed.joints,
    jointReferences: jointed.jointReferences,
    rig: jointed.rig,
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
  return dressModel(model, detail, ANIMAL_DETAILS.insect);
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
  const share = (factor: IAutoMovieModelDeclaration.IExpression<never>) =>
    scaled<Dimension>(factor, { dimension: "length" });
  const [out, up, ahead] = wing.root;
  const parts: Node<IAutoMovieModelElement>[] = [];
  const connections: Node<IAutoMovieModelConnection>[] = [];
  const joints: Node<IAutoMovieModelJoint<Affordance>>[] = [];
  const allBlades: string[] = [];
  const enabled = { operator: ">", left: wing.blades.length, right: 0 } as const;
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
            x: share(scaled(x, across)),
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
                  x: share(scaled(x, out)),
                  // The outline's `+Y` turns ahead and its depth down from here.
                  y: share(sum(up, scaled(0.5, wing.thickness))),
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
      enabled,
      id: `${side}${wing.id}` as const,
      kind: "hinge",
      at: {
        part: null,
        offset: { x: share(scaled(x, out)), y: share(up), z: share(ahead) },
        facing: { out: { x: 0, y: x, z: 0 }, along: { x, y: 0, z: 0 } },
      },
      travel: wing.back,
      reverse: wing.ahead,
      carries: names,
      rides: null,
    });
  }
  const fits: Node<IAutoMovieModelFit>[] = [
    { enabled, parts: [...allBlades, ...bodyIds], depth: share(wing.thickness) },
  ];
  return { parts, connections, fits, joints };
}

/** The two sides, left at +X. */
const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;
