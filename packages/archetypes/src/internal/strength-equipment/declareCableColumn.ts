import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCableMachine } from "../../models/gym/AutoMovieArchetypeCableMachine";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { geared } from "../rig-ties/geared";
import type { ICableColumnIds } from "./ICableColumnIds";
import type { ICableMachineForm } from "./ICableMachineForm";
import { STRENGTH_COLORS } from "./STRENGTH_COLORS";
import { declareSwivel } from "./declareSwivel";

/**
 * One column with its weight stack, its pulley and the handle that hangs from
 * it.
 *
 * The front post stands at `x` on the machine's origin line and the rear one
 * `depth` behind it. The stack rises between them by the handle's draw over the
 * machine's ratio.
 *
 * @param params The machine's parameters.
 * @param name Ends the parts' ids: empty, or the column's side.
 * @param ids The joint and grip ids of this column.
 * @param x The column's middle across the machine.
 */
export function declareCableColumn(
  params: AutoMovieArchetypeCableMachine.IParams,
  name: "" | "-left" | "-right",
  ids: ICableColumnIds,
  x: Length,
): ICableMachineForm {
  const colors = { ...STRENGTH_COLORS.cableMachine, ...params.colors };
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const width = quantity<Dimension>("width");
  const tube = quantity<Dimension>("tube");
  const stackWidth = quantity<Dimension>("stackWidth");
  const lifted = quantity<Dimension>("lifted");
  const resting = quantity<Dimension>("resting");
  const low = quantity<Dimension>("low");
  const pulley = quantity<Dimension>("pulley");
  const cable = scaled(0.5, quantity<Dimension>("cable"));
  const hang = quantity<Dimension>("hang");
  const handleLength = quantity<Dimension>("handleLength");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const rear = difference(depth, tube);
  const between = scaled(0.5, rear);
  /** The pulley's axle, ahead of the column where the user stands. */
  const ahead = scaled(-1, quantity<Dimension>("reach"));
  const axle = { x, y: low, z: ahead } as const;
  const held = { x, y: difference(low, hang), z: ahead } as const;
  const moves = params.high !== params.low;
  const whole = params.selected === params.stackMass;
  const id = (part: string): string => `${part}${name}`;
  const facing = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 1, y: 0, z: 0 },
  } as const;
  const carried = moves ? ids.carriage : null;
  const carriage = [id("carriage"), id("pulley-arm")];

  const post = (part: string): ICableMachineForm.Node<IAutoMovieModelElement> => ({
    id: id(part),
    color: colors.frame,
    shape: {
      type: "box",
      width: tube,
      height: difference(height, scaled(2, tube)),
      depth: tube,
    },
  });
  const beam = (part: string): ICableMachineForm.Node<IAutoMovieModelElement> => ({
    id: id(part),
    color: colors.frame,
    shape: { type: "box", width: tube, height: tube, depth },
  });
  const plates = (
    part: string,
    tall: Length,
  ): ICableMachineForm.Node<IAutoMovieModelElement> => ({
    id: id(part),
    color: colors.stack,
    shape: {
      type: "box",
      width: stackWidth,
      height: tall,
      depth: quantity<Dimension>("stackDepth"),
    },
  });
  const rod = (
    part: string,
    side: 1 | -1,
  ): ICableMachineForm.Node<IAutoMovieModelElement> => {
    const at = sum(x, scaled(scaled<never>(side, 0.5), quantity<Dimension>("rodSpacing")));
    return {
      id: id(part),
      color: colors.metal,
      shape: {
        type: "strut",
        radius: scaled(0.5, quantity<Dimension>("rod")),
        from: { part: null, offset: { x: at, y: tube, z: between } },
        to: {
          part: null,
          offset: { x: at, y: difference(height, tube), z: between },
        },
      },
    };
  };
  const grips = params.hands === undefined
    ? [{ id: ids.grip, at: 0 as Length, length: handleLength }]
    : [
        {
          id: "leftGrip" as const,
          at: scaled(0.5, quantity<Dimension>("hands")),
          length: quantity<Dimension>("hand"),
        },
        {
          id: "rightGrip" as const,
          at: scaled(-0.5, quantity<Dimension>("hands")),
          length: quantity<Dimension>("hand"),
        },
      ];
  /** The cable's end, `yoke` before the handle's axis. */
  const end = {
    part: id("handle"),
    axes: "model",
    offset: { y: params.yoke === undefined ? 0 : quantity<Dimension>("yoke") },
  } as const;

  return {
    parts: [
      beam("base"), beam("top"), post("post-front"), post("post-rear"),
      ...["foot-front", "foot-rear"].map((
        part,
      ): ICableMachineForm.Node<IAutoMovieModelElement> => ({
        id: id(part), color: colors.frame,
        shape: { type: "box", width, height: tube, depth: tube },
      })),
      rod("rod-left", 1), rod("rod-right", -1),
      ...(whole ? [] : [plates("stack-resting", resting)]),
      plates("stack-lifted", lifted),
      {
        id: id("carriage"), color: colors.metal,
        shape: {
          type: "box", width: tube,
          height: quantity<Dimension>("carriageHeight"), depth: quantity<Dimension>("carriageDepth"),
        },
      },
      {
        id: id("pulley-arm"), color: colors.metal,
        shape: {
          type: "strut", radius: scaled(0.5, quantity<Dimension>("pulleyArm")),
          from: { part: id("carriage"), align: { z: "min" } },
          to: { part: null, offset: axle },
        },
      },
      {
        id: id("pulley"), color: colors.handle,
        shape: {
          type: "strut", radius: scaled(0.5, pulley),
          from: { part: null, offset: { ...axle, x: sum(x, scaled(-0.5, quantity<Dimension>("pulleyWidth"))) } },
          to: { part: null, offset: { ...axle, x: sum(x, scaled(0.5, quantity<Dimension>("pulleyWidth"))) } },
        },
      },
      {
        id: id("handle"), color: colors.handle,
        shape: {
          type: "strut", radius: scaled(0.5, handleDiameter),
          from: { part: null, offset: { ...held, x: sum(x, scaled(-0.5, handleLength)) } },
          to: { part: null, offset: { ...held, x: sum(x, scaled(0.5, handleLength)) } },
        },
      },
    ],
    connections: [
      { parent: { part: null, offset: { x, z: scaled(-0.5, tube) } }, child: { part: id("base"), align: { y: "min", z: "min" } } },
      { parent: { part: null, offset: { x, y: height, z: scaled(-0.5, tube) } }, child: { part: id("top"), align: { y: "max", z: "min" } } },
      { parent: { part: null, offset: { x, y: tube } }, child: { part: id("post-front"), align: { y: "min" } } },
      { parent: { part: null, offset: { x, y: tube, z: rear } }, child: { part: id("post-rear"), align: { y: "min" } } },
      { parent: { part: null, offset: { x } }, child: { part: id("foot-front"), align: { y: "min" } } },
      { parent: { part: null, offset: { x, z: rear } }, child: { part: id("foot-rear"), align: { y: "min" } } },
      ...(whole
        ? []
        : [{
            parent: { part: null, offset: { x, y: tube, z: between } },
            child: { part: id("stack-resting"), align: { y: "min" as const } },
          }]),
      {
        parent: { part: null, offset: { x, y: whole ? tube : sum(tube, resting), z: between } },
        child: { part: id("stack-lifted"), align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { x, y: low, z: scaled(-0.5, tube) } },
        child: { part: id("carriage"), align: { z: "max" } },
      },
    ],
    fits: [
      { parts: [id("base"), id("foot-front"), id("foot-rear")], depth: tube },
      {
        parts: [id("rod-left"), id("rod-right"), id("stack-lifted"), ...(whole ? [] : [id("stack-resting")])],
        depth: scaled(0.5, sum(quantity<Dimension>("stackDepth"), quantity<Dimension>("rod"))),
      },
      { parts: [id("pulley-arm"), id("pulley")], depth: scaled(0.5, pulley) },
    ],
    joints: [
      ...(moves
        ? [{
            id: ids.carriage, kind: "slider",
            at: {
              part: id("carriage"), align: { z: "min" }, axes: "model",
              facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
            },
            travel: quantity<Dimension>("shift"),
            carries: carriage,
            rides: null,
          } satisfies ICableMachineForm.Node<IAutoMovieModelJoint<Affordance>>]
        : []),
      // At rest the cable hangs. The pulley swivels with it about the vertical.
      ...declareSwivel<Affordance>(ids, { x: 1, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }, carried).map(
        (
          { facing: turned, ...hinge },
        ): ICableMachineForm.Node<IAutoMovieModelJoint<Affordance>> => ({
          ...hinge, kind: "hinge",
          at: { part: null, offset: axle, facing: turned },
          carries: hinge.id === ids.swing ? [id("pulley")] : [],
        }),
      ),
      {
        id: ids.draw, kind: "slider",
        at: {
          part: null, offset: held,
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: -1, z: 0 } },
        },
        travel: quantity<Dimension>("draw"),
        carries: [id("handle")],
        rides: ids.twist,
      },
      {
        id: ids.stack, kind: "slider",
        at: {
          part: id("stack-lifted"), align: { y: "max" }, axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: quantity<Dimension>("lift"),
        carries: [id("stack-lifted")],
        rides: null,
      },
    ],
    couplings: [
      geared<Dimension>(ids.stack, ids.draw, { operator: "/", left: 1, right: quantity<Dimension>("ratio") }),
    ],
    lines: [
      {
        id: id("cable"), color: colors.metal, radius: cable,
        from: { part: id("stack-lifted"), align: { y: "max" } },
        through: [
          { at: { part: id("top"), align: { y: "min" } } },
          { at: { part: id("top"), align: { y: "min", z: "min" } } },
          {
            at: { part: id("pulley") },
            round: {
              radius: sum(scaled(0.5, pulley), cable),
              axis: { x: 1, y: 0, z: 0 },
              side: { x: 0, y: 0, z: -1 },
            },
          },
        ],
        to: end,
      },
      ...(params.yoke === undefined
        ? []
        : (["min", "max"] as const).map((
          side,
        ): ICableMachineForm.Node<IAutoMovieModelLine> => ({
            id: id(`yoke-${side}`), color: colors.handle, radius: cable,
            from: end, to: { part: id("handle"), align: { y: side } },
          }))),
    ],
    sites: grips.map((
      grip,
    ): ICableMachineForm.Node<IAutoMovieModelSite<Affordance>> => ({
      id: grip.id, symmetry: "round",
      at: { part: id("handle"), axes: "model", offset: { x: grip.at }, facing },
      aperture: handleDiameter, length: grip.length,
    })),
  };
}
type Affordance = AutoMovieArchetypeCableMachine.Affordance;
type Dimension = AutoMovieArchetypeCableMachine.Dimension;

type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
