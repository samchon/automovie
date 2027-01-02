import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeWheelService } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelService";
import { JOINERY_DRESSES } from "../../detail-forms/JOINERY_DRESSES";
import { EASED_ROD } from "../mechanism/EASED_ROD";
import { WHEEL_SERVICE_SIZE } from "../../wheel-service/WHEEL_SERVICE_SIZE";
import { serviceSize } from "./serviceSize";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Pt = readonly [E, E, E];

const sum = (...t: readonly E[]): E =>
  t.length === 0 ? 0 : t.length === 1 ? t[0]! : AutoMovieArchetypeMeasure.sum([t[0]!, t[1]!, ...t.slice(2)]);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const prod = (...f: readonly E[]): E =>
  f.length === 0 ? 1 : f.length === 1 ? f[0]! : AutoMovieArchetypeMeasure.product([f[0]!, f[1]!, ...f.slice(2)]);
const div = (a: E, b: E): E => AutoMovieArchetypeMeasure.ratio(a, b);
const half = (v: E): E => prod(0.5, v);
const neg = (v: E): E => prod(-1, v);
const idFrame = (xyz: Pt = [0, 0, 0]) => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const anchor = (xyz: Pt) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });

/**
 * Declare a rack in a square guide, which a crank about `+Z` winds up by the circumference of its
 * pinion in each turn.
 */
export function declareServiceJackPart(
  params: AutoMovieArchetypeWheelService.IPartParams = {},
): IAutoMoviePartAssembly {
  const { jackRise = WHEEL_SERVICE_SIZE.jackRise } = params;
  const size = serviceSize(params);
  const { baseThickness, guideHeight, guideOpening, guideWall, rackWidth, rackFoot } = size;
  const { saddleWidth, saddleThickness, shaftHeight, crankReach, crankGripLength, jackLift } = size;
  const top: E = diff(size.radius, size.carrierDrop);
  const under: E = diff(top, saddleThickness);
  const face: E = sum(half(guideOpening), guideWall);
  const wall: E = half(sum(guideOpening, guideWall));
  const guide: E = sum(baseThickness, half(guideHeight));
  const crank: E = sum(face, size.shaftLength);
  const handle: Pt = [crankReach, shaftHeight, sum(crank, half(crankGripLength))];
  const liftPivot = AutoMovieArchetypeLocalFrame.facing([0, rackFoot, 0], [0, 1, 0]);
  const turnPivot = AutoMovieArchetypeLocalFrame.facing([0, shaftHeight, crank], [0, 0, 1], [1, 0, 0]);

  const boxLeaf = (w: E, h: E, d: E, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...AutoMovieArchetypeMatter.shared("steel"), weight: { type: "allocated", density: 7850 }, shape: { type: "box", width: w, height: h, depth: d } },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      drawing: drawing ?? JOINERY_DRESSES.board,
    });
  const barLeaf = (material: AutoMovieArchetypeMatter.Kind, radius: E, from: Pt, to: Pt, allocated: boolean, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.shared(material),
        weight: allocated ? { type: "allocated" } : { type: "allocated", density: 7850 },
        shape: { type: "strut", from: anchor(from), to: anchor(to), radius },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      drawing: drawing ?? EASED_ROD,
    });

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base"),
          footMount: AutoMovieArchetypeLocalFrame.port(idFrame([0, half(baseThickness), 0]), "support"),
          sideLeftMount: AutoMovieArchetypeLocalFrame.port(idFrame([wall, guide, 0]), "support"),
          sideRightMount: AutoMovieArchetypeLocalFrame.port(idFrame([neg(wall), guide, 0]), "support"),
          endFrontMount: AutoMovieArchetypeLocalFrame.port(idFrame([0, guide, wall]), "support"),
          endRearMount: AutoMovieArchetypeLocalFrame.port(idFrame([0, guide, neg(wall)]), "support"),
          liftPivot: AutoMovieArchetypeLocalFrame.port(liftPivot, "support"),
          turnPivot: AutoMovieArchetypeLocalFrame.port(turnPivot, "support"),
        }),
      ),
      "body-foot": AutoMovieArchetypePart.use(boxLeaf(size.baseWidth, baseThickness, size.baseDepth, params.drawings?.["body-foot"])),
      "body-guideSide": AutoMovieArchetypePart.repeat(
        AutoMovieArchetypePart.use(boxLeaf(guideWall, guideHeight, prod(2, face), params.drawings?.["body-guideSide"])),
        [{ key: "left" }, { key: "right" }],
      ),
      "body-guideEnd": AutoMovieArchetypePart.repeat(
        AutoMovieArchetypePart.use(boxLeaf(guideOpening, guideHeight, guideWall, params.drawings?.["body-guideEnd"])),
        [{ key: "front" }, { key: "rear" }],
      ),
      lift: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            root: AutoMovieArchetypeLocalFrame.port(liftPivot, "base"),
            rackMount: AutoMovieArchetypeLocalFrame.port(idFrame([0, half(sum(under, rackFoot)), 0]), "support"),
            saddleMount: AutoMovieArchetypeLocalFrame.port(idFrame([0, diff(top, half(saddleThickness)), 0]), "support"),
            mount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, top, 0], [0, 1, 0]), "both"),
          },
          {
            mount: AutoMovieArchetypeContact.pad({
              frame: AutoMovieArchetypeLocalFrame.facing([0, top, 0], [0, 1, 0]),
              width: saddleWidth,
              depth: saddleWidth,
            }),
          },
        ),
      ),
      "lift-rack": AutoMovieArchetypePart.use(boxLeaf(rackWidth, diff(under, rackFoot), rackWidth, params.drawings?.["lift-rack"])),
      "lift-saddle": AutoMovieArchetypePart.use(boxLeaf(saddleWidth, saddleThickness, saddleWidth, params.drawings?.["lift-saddle"])),
      turn: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            root: AutoMovieArchetypeLocalFrame.port(turnPivot, "base"),
            origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "support"),
            grip: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing(handle, [1, 0, 0], [0, 0, 1]), "both"),
          },
          {
            grip: AutoMovieArchetypeContact.grip({
              frame: AutoMovieArchetypeLocalFrame.facing(handle, [1, 0, 0], [0, 0, 1]),
              length: crankGripLength,
              radius: size.crankGripRadius,
            }),
          },
        ),
      ),
      "turn-shaft": AutoMovieArchetypePart.use(barLeaf("steel", size.shaftRadius, [0, shaftHeight, face], [0, shaftHeight, crank], false, params.drawings?.["turn-shaft"])),
      "turn-arm": AutoMovieArchetypePart.use(barLeaf("steel", size.crankArmRadius, [0, shaftHeight, crank], [crankReach, shaftHeight, crank], false, params.drawings?.["turn-arm"])),
      "turn-handle": AutoMovieArchetypePart.use(barLeaf("rubber", size.crankGripRadius, [crankReach, shaftHeight, crank], [crankReach, shaftHeight, sum(crank, crankGripLength)], true, params.drawings?.["turn-handle"])),
    },
    joins: {
      "body-foot": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "footMount"), AutoMovieArchetypePart.ref("body-foot", "origin")),
      "body-guideSide-left": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "sideLeftMount"), AutoMovieArchetypePart.ref("body-guideSide", "origin", "left")),
      "body-guideSide-right": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "sideRightMount"), AutoMovieArchetypePart.ref("body-guideSide", "origin", "right")),
      "body-guideEnd-front": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "endFrontMount"), AutoMovieArchetypePart.ref("body-guideEnd", "origin", "front")),
      "body-guideEnd-rear": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "endRearMount"), AutoMovieArchetypePart.ref("body-guideEnd", "origin", "rear")),
      lift: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "liftPivot"), AutoMovieArchetypePart.ref("lift", "root"), [0, jackLift], { drive: "follower" }),
      "lift-rack": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("lift", "rackMount"), AutoMovieArchetypePart.ref("lift-rack", "origin")),
      "lift-saddle": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("lift", "saddleMount"), AutoMovieArchetypePart.ref("lift-saddle", "origin")),
      turn: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "turnPivot"), AutoMovieArchetypePart.ref("turn", "root"), [0, prod(360, div(jackLift, jackRise))]),
      "turn-shaft": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("turn", "origin"), AutoMovieArchetypePart.ref("turn-shaft", "origin")),
      "turn-arm": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("turn", "origin"), AutoMovieArchetypePart.ref("turn-arm", "origin")),
      "turn-handle": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("turn", "origin"), AutoMovieArchetypePart.ref("turn-handle", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      mount: AutoMovieArchetypePart.ref("lift", "mount"),
      grip: AutoMovieArchetypePart.ref("turn", "grip"),
    },
    sites: {
      mount: AutoMovieArchetypePart.ref("lift", "mount"),
      grip: AutoMovieArchetypePart.ref("turn", "grip"),
    },
    controls: { lift: { joint: "lift" }, turn: { joint: "turn" } },
    rig: {
      couplings: [AutoMovieArchetypeCoupling.follow({ id: "liftFollowsTurn", leader: "turn", follower: "lift" }, div(jackRise, 360))],
    },
    totalKg: params.mass ?? 3,
  });
}
