import type { IAutoMovieModelDeclaration, IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { CART_INPUTS } from "../../executable/cases/internal/CART_INPUTS";
import { CART_SPECIMENS } from "../../executable/cases/internal/CART_SPECIMENS";
import type { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeCarriage as Carriage } from "../../models/vehicles/land/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart as Cart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { AutoMovieArchetypeChariot as Chariot } from "../../models/vehicles/land/AutoMovieArchetypeChariot";
import { AutoMovieArchetypeDragged as Dragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";
import { AutoMovieArchetypeHorseCart as HorseCart } from "../../models/vehicles/land/AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber as Limber } from "../../models/vehicles/land/AutoMovieArchetypeLimber";
import { AutoMovieArchetypeLugWrench as LugWrench } from "../../models/vehicles/land/AutoMovieArchetypeLugWrench";
import { AutoMovieArchetypeRickshaw as Rickshaw } from "../../models/vehicles/land/AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeServiceJack as ServiceJack } from "../../models/vehicles/land/AutoMovieArchetypeServiceJack";
import { AutoMovieArchetypeServiceWheel as ServiceWheel } from "../../models/vehicles/land/AutoMovieArchetypeServiceWheel";
import { AutoMovieArchetypeShoppingTrolley as ShoppingTrolley } from "../../models/vehicles/land/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWagon as Wagon } from "../../models/vehicles/land/AutoMovieArchetypeWagon";
import { AutoMovieArchetypeWheelFastener as WheelFastener } from "../../models/vehicles/land/AutoMovieArchetypeWheelFastener";
import { AutoMovieArchetypeWheelHub as WheelHub } from "../../models/vehicles/land/AutoMovieArchetypeWheelHub";
import { AutoMovieArchetypeWheelService as WheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { AutoMovieArchetypeWheelbarrow as Wheelbarrow } from "../../models/vehicles/land/AutoMovieArchetypeWheelbarrow";
import { AutoMovieArchetypeWheelchair as Wheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";

interface ICarrier {
  readonly kind: Cart.Kind;
  readonly draw: (options: Detail.IOptions) => ReturnType<typeof Cart.create>;
  readonly target: string;
  readonly travel: readonly IAutoMovieModelReader.IState[];
}

const axle: readonly IAutoMovieModelReader.IState[] = [
  { leftSpin: [180], rightSpin: [180] }, { leftSpin: [360], rightSpin: [360] },
];

const carriers: readonly ICarrier[] = [
  {
    kind: "carriage", target: "body-roof",
    draw: (options: Detail.IOptions): ReturnType<typeof Cart.create> => Carriage.create({ ...CART_INPUTS.carriage, measurements: CART_SPECIMENS, ...options }, 7),
    travel: [{ leftDoor: [45], frontAxle: [20] }, { leftDoor: [90], frontAxle: [40] }],
  },
  {
    kind: "chariot", target: "siding-front", travel: axle,
    draw: (options: Detail.IOptions): ReturnType<typeof Cart.create> => Chariot.create({ ...CART_INPUTS.chariot, ...options }, 7),
  },
  {
    kind: "cart", target: "cushion", travel: axle,
    draw: (options: Detail.IOptions): ReturnType<typeof Cart.create> => HorseCart.create({ ...CART_INPUTS.cart, measurements: CART_SPECIMENS, ...options }, 7),
  },
  {
    kind: "limber", target: "chest-lid",
    draw: (options: Detail.IOptions): ReturnType<typeof Cart.create> => Limber.create(options, 7),
    travel: [{ chest: [45] }, { chest: [90] }],
  },
  {
    kind: "rickshaw", target: "backrest", travel: axle,
    draw: (options: Detail.IOptions): ReturnType<typeof Cart.create> => Rickshaw.create({ ...CART_INPUTS.rickshaw, measurements: CART_SPECIMENS, ...options }, 7),
  },
  {
    kind: "trolley", target: "handle",
    draw: (options: Detail.IOptions): ReturnType<typeof Cart.create> => ShoppingTrolley.create({ ...CART_INPUTS.trolley, ...options }, 7),
    travel: [{ frontLeftSwivel: [90], frontLeftSpin: [180] }, { frontLeftSwivel: [180], frontLeftSpin: [360] }],
  },
  {
    kind: "wagon", target: "bed-floor",
    draw: (options: Detail.IOptions): ReturnType<typeof Cart.create> => Wagon.create(options, 7),
    travel: [{ rearLeftSpin: [180] }, { rearLeftSpin: [360] }],
  },
  {
    kind: "wheelbarrow", target: "tray",
    draw: (options: Detail.IOptions): ReturnType<typeof Cart.create> => Wheelbarrow.create({ ...CART_INPUTS.wheelbarrow, ...options }, 7),
    travel: [{ wheelSpin: [180] }, { wheelSpin: [360] }],
  },
];

for (const { kind, draw, target, travel } of carriers)
  test(`land detail keeps the ${kind} fittings aligned through travel`, (): void => {
    const high: Cart.IParams = { ...CART_INPUTS[kind], measurements: CART_SPECIMENS, kind, detail: "high" };
    assert.deepEqual(draw({ detail: "high" }).drawings, Cart.create(high, 7).drawings);
    assertDetailSelection(draw, target, travel);
  });

test("land detail follows the author's cart bed and axle", (): void => {
  const cart: Cart.IOwnParams = {
    kind: "own", carrier: { axles: 1, body: "bed", draught: "hands" },
    mass: 40, wheelDiameter: 0.7, track: 1.1, length: 1.2, width: 0.7,
    bedDepth: 0.25, gripHeight: 0.9, gripLength: 0.3, shaftSpacing: 0.55, shaftLength: 0.9,
  };
  assertDetailSelection((options: Detail.IOptions): ReturnType<typeof Cart.create> => Cart.create({ ...cart, ...options }), "bed-left", axle);
});

interface IComponent {
  readonly build: (params: WheelService.IParams) => IAutoMovieModelDeclaration<string, WheelService.Dimension>;
  readonly alias: IComponent["build"];
  readonly target: string;
  readonly travel: readonly IAutoMovieModelReader.IState[];
}

const components: readonly IComponent[] = [
  { build: WheelHub.create, alias: WheelService.createHub, target: "carrier", travel: [{ spin: [90] }, { spin: [180] }] },
  { build: WheelFastener.create, alias: WheelService.createFastener, target: "head", travel: [{ turn: [45] }, { turn: [90] }] },
  { build: ServiceJack.create, alias: WheelService.createJack, target: "saddle", travel: [{ turn: [540] }, { turn: [1080] }] },
  { build: ServiceWheel.create, alias: WheelService.createWheel, target: "tyre", travel: [] },
  { build: LugWrench.create, alias: WheelService.createWrench, target: "socket-back", travel: [] },
];

for (const { build, alias, target, travel } of components)
  test(`land detail keeps the service ${target} on its physical mounting`, (): void => {
    const params: WheelService.IParams = { mass: 4.8, sizes: { jackLift: 0.09, jackRise: 0.03 } };
    assert.deepEqual(build({ ...params, detail: "high" }), alias({ ...params, detail: "high" }));
    assertDetailSelection((options: Detail.IOptions): ReturnType<IComponent["build"]> => build({ ...params, ...options }), target, travel);
  });

const implementsByKind: readonly Dragged.IParams[] = [
  { kind: "log", ...Dragged.REFERENCE.log },
  { kind: "harrow", ...Dragged.REFERENCE.harrow },
  { kind: "plough", ...Dragged.REFERENCE.plough },
  { kind: "sledge", ...Dragged.REFERENCE.sledge },
];

const targets: Readonly<Record<Dragged.Kind, string>> = {
  log: "log", harrow: "frame-front", plough: "share", sledge: "bed",
};

for (const params of implementsByKind)
  test(`land detail follows the original ${params.kind} dimensions`, (): void => {
    assertDetailSelection((options: Detail.IOptions): ReturnType<typeof Dragged.create> => Dragged.create({ ...params, ...options }), targets[params.kind], []);
  });

for (const kind of ["selfPropelled", "transport"] as const)
  test(`land detail keeps the ${kind} footplate on its moving hanger`, (): void => {
    const params: Wheelchair.IParams = { kind, swingAwayFootplates: true };
    assertDetailSelection((options: Detail.IOptions): ReturnType<typeof Wheelchair.create> => Wheelchair.create({ ...params, ...options }, 1), "footplate-left", [
      { leftSpin: [180], footplateHingeLeft: [45] },
      { leftSpin: [360], footplateHingeLeft: [90] },
    ]);
  });
