import {
  AutoMovieArchetypeBook,
  AutoMovieArchetypeBookcase,
  AutoMovieArchetypeDrinkware,
  AutoMovieArchetypeMoldedCrate,
  AutoMovieArchetypePendantLamp,
  AutoMovieArchetypeSeat,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import {
  AutoMovieEngineBuiltEnvironmentWorkflow,
  AutoMovieEngineFraming,
  AutoMovieEngineMatrix4,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieGeometry,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePropBox,
  IAutoMovieQuaternion,
  IAutoMovieSetPieceSupport,
  IAutoMovieStageSetPiece,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { slab } from "../../../../tooling/test-runner/src/support/archetypes/slab";

/**
 * The set-piece support report judges a piece against the upward and downward
 * faces its host's triangles offer, not against the host's whole box.
 *
 * Scenarios, each with every host unturned, turned 90° about Y, and turned 90°
 * about Y after a 10° tilt about X:
 *
 * 1. A cup on a stock dining chair's seat is `resting` on the chair at the seat
 *    face's height, within 1e-9 m.
 * 2. A book on a stock bookcase's middle shelf is `resting` on the bookcase.
 * 3. A crate on a stock dining table is `resting` on the table.
 * 4. A cup 5 mm above another chair's seat is `floating` with gap 0.005 m over
 *    that chair, though the floor is also under it.
 * 5. A crate pushed 10 mm into another table's top is `sunk` with gap -0.01 m
 *    against the table, though the floor is also under it.
 * 6. A pendant lamp whose top meets a ceiling slab's underside is `hanging` from
 *    the slab with gap 0 within 1e-9 m.
 * 7. The report over the reversed set is the same report reversed.
 * 8. Each model's geometry is read once per report, though the chair, table and
 *    cup models are each staged twice.
 */
export function test_environment_support_report_faces(): void {
  const turns: [string, IAutoMovieQuaternion][] = [
    ["unturned", AutoMovieEngineQuaternion.identity()],
    [
      "turned",
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
    ],
    [
      "turned and tilted",
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(10),
      ),
    ],
  ];
  const facts: Record<string, boolean> = namedFacts(
    turns.flatMap(
      ([name, turn]: [string, IAutoMovieQuaternion]): [
        string,
        () => boolean,
      ][] => scenarioFacts(name, turn),
    ),
  );
  TestValidator.predicate(
    `environment support report faces: ${Object.entries(facts)
      .filter(([, ok]: [string, boolean]): boolean => !ok)
      .map(([name]: [string, boolean]): string => name)
      .join("; ")}`,
    Object.values(facts).every((ok: boolean): boolean => ok) &&
      Object.keys(facts).length === 3 * 8,
  );
}

/*
 * The eight facts of one host turn.
 */
function scenarioFacts(
  name: string,
  turn: IAutoMovieQuaternion,
): [string, () => boolean][] {
  const reads: Map<string, number> = new Map();
  const chair: AutoMovieArchetypeSeatModel = AutoMovieArchetypeSeat.create(
    { kind: "dining" },
    31,
  );
  const bookcase: AutoMovieArchetypeBookcaseModel =
    AutoMovieArchetypeBookcase.create();
  const table: AutoMovieArchetypeTableModel = AutoMovieArchetypeTable.create(
    { kind: "dining" },
    17,
  );
  const cup: IAutoMovieModel = AutoMovieArchetypeDrinkware.create({
    kind: "cup",
  });
  const book: IAutoMovieModel = AutoMovieArchetypeBook.create();
  const crate: IAutoMovieModel = AutoMovieArchetypeMoldedCrate.create({}, 1021);
  const lamp: IAutoMovieModel = AutoMovieArchetypePendantLamp.create();
  const ceiling: IAutoMovieModel = slabModel("ceiling", slab(2, 0.2, 2));
  const floor: IAutoMovieModel = slabModel("floor", slab(20, 0.1, 20));
  const models: IAutoMovieModel[] = [
    counted("chair", chair, reads),
    counted("bookcase", bookcase, reads),
    counted("table", table, reads),
    counted("cup", cup, reads),
    counted("book", book, reads),
    counted("crate", crate, reads),
    counted("lamp", lamp, reads),
    counted("ceiling", ceiling, reads),
    counted("floor", floor, reads),
  ];
  const yaw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 0, y: 1, z: 0 },
  )(name === "unturned" ? 0 : 90);

  // Hosts stand 3 m apart on a floor whose top is at y = 0; each guest sits on
  // the host face it is meant to meet, computed from the host's own frame.
  const floorRest: IAutoMoviePropBox = rest(floor);
  const set: IAutoMovieStageSetPiece[] = [
    {
      node: "floor",
      model: "floor",
      position: { x: 0, y: -floorRest.max.y, z: 0 },
    },
  ];
  function host(
    node: string,
    model: string,
    position: IAutoMovieVector3,
  ): number[] {
    set.push({ node, model, position, rotation: turn });
    return AutoMovieEngineMatrix4.compose(position, turn, { x: 1, y: 1, z: 1 });
  }
  function guest(
    node: string,
    model: IAutoMovieModel,
    id: string,
    matrix: number[],
    local: IAutoMovieVector3,
    side: "top" | "underside",
    offset: number,
  ): void {
    const plane: IPlane = {
      point: AutoMovieEngineMatrix4.transformPoint(matrix, local),
      normal: AutoMovieEngineQuaternion.rotateVector(turn, {
        x: 0,
        y: 1,
        z: 0,
      }),
    };
    const box: IAutoMoviePropBox = rest(model);
    const placed: number[] = AutoMovieEngineMatrix4.compose(
      { x: plane.point.x, y: 0, z: plane.point.z },
      yaw,
      { x: 1, y: 1, z: 1 },
    );
    const corners: IAutoMovieVector3[] = [
      [box.min.x, box.min.z],
      [box.max.x, box.min.z],
      [box.max.x, box.max.z],
      [box.min.x, box.max.z],
    ].map(
      ([x, z]: number[]): IAutoMovieVector3 =>
        AutoMovieEngineMatrix4.transformPoint(placed, { x: x!, y: 0, z: z! }),
    );
    const xs: number[] = corners.map(
      (corner: IAutoMovieVector3): number => corner.x,
    );
    const zs: number[] = corners.map(
      (corner: IAutoMovieVector3): number => corner.z,
    );
    const probes: number[] = [
      [Math.min(...xs), Math.min(...zs)],
      [Math.max(...xs), Math.min(...zs)],
      [Math.max(...xs), Math.max(...zs)],
      [Math.min(...xs), Math.max(...zs)],
      [
        (Math.min(...xs) + Math.max(...xs)) / 2,
        (Math.min(...zs) + Math.max(...zs)) / 2,
      ],
    ].map(([x, z]: number[]): number => heightAt(plane, x!, z!));
    set.push({
      node,
      model: id,
      position: {
        x: plane.point.x,
        y:
          side === "top"
            ? Math.max(...probes) - box.min.y + offset
            : Math.min(...probes) - box.max.y - offset,
        z: plane.point.z,
      },
      rotation: yaw,
    });
  }
  const seat: number = chair.affordance("seat").frame.translation.y;
  const shelf: IAutoMovieVector3 =
    bookcase.affordance("shelf3").frame.translation;
  const top: IAutoMovieVector3 = table.affordance("stack").frame.translation;
  const chairA: number[] = host("chairA", "chair", { x: -3, y: 0, z: 0 });
  guest("cupOnSeat", cup, "cup", chairA, { x: 0, y: seat, z: 0 }, "top", 0);
  const chairB: number[] = host("chairB", "chair", { x: -3, y: 0, z: 3 });
  guest(
    "cupOverSeat",
    cup,
    "cup",
    chairB,
    { x: 0, y: seat, z: 0 },
    "top",
    0.005,
  );
  const shelves: number[] = host("bookcase", "bookcase", { x: 0, y: 0, z: 0 });
  guest("book", book, "book", shelves, shelf, "top", 0);
  const tableA: number[] = host("tableA", "table", { x: 3, y: 0, z: 0 });
  guest("crateOnTop", crate, "crate", tableA, top, "top", 0);
  const tableB: number[] = host("tableB", "table", { x: 3, y: 0, z: 3 });
  guest("crateInTop", crate, "crate", tableB, top, "top", -0.01);
  const slabRest: IAutoMoviePropBox = rest(ceiling);
  const above: number[] = host("ceiling", "ceiling", { x: 0, y: 2.7, z: 4 });
  guest(
    "lamp",
    lamp,
    "lamp",
    above,
    { x: 0, y: slabRest.min.y, z: 0 },
    "underside",
    0,
  );

  const report: IAutoMovieSetPieceSupport[] =
    AutoMovieEngineBuiltEnvironmentWorkflow.environmentSupportReport({
      set,
      models,
      props: [],
    });
  const once: boolean = models.every(
    (model: IAutoMovieModel): boolean =>
      reads.get(model.id) === model.parts.length,
  );
  const reversed: IAutoMovieSetPieceSupport[] =
    AutoMovieEngineBuiltEnvironmentWorkflow.environmentSupportReport({
      set: [...set].reverse(),
      models,
      props: [],
    });
  function finding(node: string): IAutoMovieSetPieceSupport | undefined {
    return report.find(
      (entry: IAutoMovieSetPieceSupport): boolean => entry.node === node,
    );
  }
  function sits(
    node: string,
    status: IAutoMovieSetPieceSupport["status"],
    support: string,
    gap: number,
  ): boolean {
    const entry: IAutoMovieSetPieceSupport | undefined = finding(node);
    return (
      entry?.status === status &&
      entry.support === support &&
      entry.gap !== null &&
      nclose(entry.gap, gap, 1e-9)
    );
  }
  return [
    [
      `${name}: a cup on a chair seat rests on the chair at the seat`,
      (): boolean => sits("cupOnSeat", "resting", "chairA", 0),
    ],
    [
      `${name}: a book on a bookcase's middle shelf rests on the bookcase`,
      (): boolean => sits("book", "resting", "bookcase", 0),
    ],
    [
      `${name}: a crate on a table rests on the table`,
      (): boolean => sits("crateOnTop", "resting", "tableA", 0),
    ],
    [
      `${name}: a cup 5 mm over a chair seat floats 5 mm over it`,
      (): boolean => sits("cupOverSeat", "floating", "chairB", 0.005),
    ],
    [
      `${name}: a crate 10 mm into a table top is sunk 10 mm into it`,
      (): boolean => sits("crateInTop", "sunk", "tableB", -0.01),
    ],
    [
      `${name}: a lamp meeting a ceiling slab's underside hangs from it`,
      (): boolean => sits("lamp", "hanging", "ceiling", 0),
    ],
    [
      `${name}: the reversed set reports the same findings reversed`,
      (): boolean =>
        JSON.stringify([...reversed].reverse()) === JSON.stringify(report),
    ],
    [
      `${name}: each model's geometry is read once per report`,
      (): boolean => once,
    ],
  ];
}

/*
 * A plane through a point with an upward unit normal.
 */
interface IPlane {
  /*
   * A point on the plane, world metres.
   */
  point: IAutoMovieVector3;

  /*
   * Its unit normal, with a positive Y component.
   */
  normal: IAutoMovieVector3;
}

/*
 * The archetype models whose contact frames place the guests.
 */
type AutoMovieArchetypeSeatModel = ReturnType<
  typeof AutoMovieArchetypeSeat.create
>;
type AutoMovieArchetypeBookcaseModel = ReturnType<
  typeof AutoMovieArchetypeBookcase.create
>;
type AutoMovieArchetypeTableModel = ReturnType<
  typeof AutoMovieArchetypeTable.create
>;

/*
 * The plane's height over a ground-plan point.
 */
function heightAt(plane: IPlane, x: number, z: number): number {
  return (
    plane.point.y -
    (plane.normal.x * (x - plane.point.x) +
      plane.normal.z * (z - plane.point.z)) /
      plane.normal.y
  );
}

/*
 * A model's rest box, measured through the engine.
 */
function rest(model: IAutoMovieModel): IAutoMoviePropBox {
  return AutoMovieEngineFraming.computeModelRestExtent(model)!;
}

/*
 * A one-part model of a mesh.
 */
function slabModel(id: string, mesh: ReturnType<typeof slab>): IAutoMovieModel {
  return {
    id,
    name: id,
    origin: "generated",
    parts: [
      {
        id: "body",
        name: "body",
        geometry: { type: "mesh", mesh },
        material: null,
        attachedBone: null,
        transform: null,
      },
    ],
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
  };
}

/*
 * A copy of a model under a new id whose parts count every read of their
 * geometry into `reads`, so one read per part means the model was realized
 * once.
 */
function counted(
  id: string,
  model: IAutoMovieModel,
  reads: Map<string, number>,
): IAutoMovieModel {
  reads.set(id, 0);
  return {
    ...model,
    id,
    parts: model.parts.map((part: IAutoMovieModelPart): IAutoMovieModelPart => {
      const geometry: IAutoMovieGeometry = part.geometry;
      return {
        ...part,
        get geometry(): IAutoMovieGeometry {
          reads.set(id, reads.get(id)! + 1);
          return geometry;
        },
      };
    }),
  };
}
