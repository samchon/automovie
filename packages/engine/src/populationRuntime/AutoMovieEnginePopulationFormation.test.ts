import assert from "node:assert/strict";
import { nclose, throwsError, vclose } from "@automovie/config";
import { IAutoMovieFormationDesign, IAutoMovieFormationMotion, type IAutoMovieFormationPlacement, type IAutoMovieFormationSlotMotion, type IAutoMovieFormationSlotPlacement, type IAutoMovieFormationStageMarkSet, type IAutoMovieSampledFormationMotion, IAutoMovieVector3, type IAutoMovieWorldSurface } from "@automovie/interface";
import { describe, test } from "vitest";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { test12ValuesClose } from "../internal/test/engine/test12ValuesClose";
import { AutoMovieEngineTransform } from "../math/AutoMovieEngineTransform";
import { AutoMovieEngineMotionValidation } from "../validation/AutoMovieEngineMotionValidation";
import { AutoMovieEnginePopulationFormation } from "./AutoMovieEnginePopulationFormation";

describe("AutoMovieEnginePopulationFormation.formationSlotRecord", (): void => {
  const UNIT: Parameters<
    typeof AutoMovieEnginePopulationFormation.formationSlotRecord
  >[0] = {
    id: "levy",
    model: "member",
    facingDeg: 30,
    seed: 42,
  };

  const AT: IAutoMovieVector3 = { x: 1, y: 2.5, z: -3 };

  /**
   * One formation slot regenerates to the member record its identity law names.
   *
   * Literal node names and carried actor, model, heading and position are checked
   * separately from phase. The phase checks repeatability, selected seed/slot
   * differences and invariance under other record edits; they do not reconstruct
   * the kernel's seeded numeric value.
   *
   * Scenarios:
   *
   * 1. An anonymous slot is named by the formation id and six-digit slot and carries
   *    the base model, heading, supplied position and phase observed for the same
   *    slot and seed.
   * 2. The same slot with an actor is named by that actor and keeps the same phase.
   * 3. Slot 0 pads to six digits and slot 1234567 keeps all seven.
   * 4. The selected neighbouring slot and changed seed draw different phases, while
   *    another actor, position, model or heading at the same slot and seed leaves
   *    the phase unchanged within [0, 1).
   *
   * @evidence contracts/development/testing.md#behavioral-verification Invokes the actual record owner and observes actor-or-padded-slot identity, carried model/position/heading and phase laws; wrong carrier fields, padding, actor override or seed/slot dependence changes the result.
   * @evidence contracts/development/testing.md#independent-expectations Literal node names and supplied record fields define the carrier oracle. The phase is read once from the owner to isolate carrier consistency, then checked by repeatability, selected seed/slot differences, unrelated-input invariance and interval bounds; this does not independently certify its exact seeded numeric value.
   * @evidence contracts/development/common.md#meaningful-documentation Anonymous and hero slots carry their authored identity and share phase. Slot padding, a neighbouring slot, a changed seed and placement-only changes distinguish name construction from phase identity.
   */
  test("one formation slot regenerates to the member record its identity law names", (): void => {
    const phase: number = AutoMovieEnginePopulationFormation.formationSlotRecord(
      UNIT,
      7,
      {
        actor: null,
        position: AT,
      },
    ).motionPhase;
    assert.ok(test12ValuesClose(
        AutoMovieEnginePopulationFormation.formationSlotRecord(UNIT, 7, {
          actor: null,
          position: AT,
        }),
        {
          slot: 7,
          node: "formation:levy:slot:000007",
          actor: null,
          model: "member",
          position: { x: 1, y: 2.5, z: -3 },
          facingDeg: 30,
          motionPhase: phase,
        },
      ), "an anonymous slot is named by its formation and slot");
    assert.ok(test12ValuesClose(
        AutoMovieEnginePopulationFormation.formationSlotRecord(UNIT, 7, {
          actor: "captain",
          position: AT,
        }),
        {
          slot: 7,
          node: "captain",
          actor: "captain",
          model: "member",
          position: { x: 1, y: 2.5, z: -3 },
          facingDeg: 30,
          motionPhase: phase,
        },
      ), "a hero slot is named by its actor and keeps the slot's phase");

    function recordPhase(
      unit: typeof UNIT,
      slot: number,
      member: { actor: string | null; position: typeof AT },
    ): number {
      return AutoMovieEnginePopulationFormation.formationSlotRecord(
        unit,
        slot,
        member,
      ).motionPhase;
    }
    assert.deepEqual(namedFacts([
        [
          "padded",
          (): boolean =>
            AutoMovieEnginePopulationFormation.formationSlotRecord(UNIT, 0, {
              actor: null,
              position: AT,
            }).node === "formation:levy:slot:000000",
        ],
        [
          "wide",
          (): boolean =>
            AutoMovieEnginePopulationFormation.formationSlotRecord(
              UNIT,
              1_234_567,
              { actor: null, position: AT },
            ).node === "formation:levy:slot:1234567",
        ],
        [
          "neighbourDiffers",
          (): boolean =>
            recordPhase(UNIT, 8, { actor: null, position: AT }) !== phase,
        ],
        [
          "seedDiffers",
          (): boolean =>
            recordPhase({ ...UNIT, seed: 43 }, 7, {
              actor: null,
              position: AT,
            }) !== phase,
        ],
        [
          "unmovedByTheRest",
          (): boolean =>
            nclose(
              recordPhase({ ...UNIT, model: "other", facingDeg: 90 }, 7, {
                actor: "banner",
                position: { x: 9, y: 9, z: 9 },
              }),
              phase,
              0,
            ),
        ],
        ["unitInterval", (): boolean => phase >= 0 && phase < 1],
      ]), {
        padded: true,
        wide: true,
        neighbourDiffers: true,
        seedDiffers: true,
        unmovedByTheRest: true,
        unitInterval: true,
      }, "the node pads the slot and the phase follows only slot and seed");
  });
});

describe("AutoMovieEnginePopulationFormation reform", (): void => {
  const FILES: number = 4;

  const RANKS: number = 3;

  const COUNT: number = FILES * RANKS;

  /** Three ranks of four, the arrangement the unit is designed in. */
  const line: Extract<IAutoMovieFormationDesign["layout"], { kind: "line" }> = {
    kind: "line",
    ranks: RANKS,
    files: FILES,
    spacing: { lateral: 2, depth: 3 },
  };

  /**
   * The same twelve as four ranks of three, seated the other way round.
   *
   * A column fills its files before its ranks where a line fills its ranks before
   * its files, so no member keeps its place: this is a re-arrangement and not the
   * same arrangement at another spacing, which is what makes the midpoints below
   * readings of the blend rather than of a scale.
   */
  const column: Extract<IAutoMovieFormationDesign["layout"], { kind: "column" }> =
    {
      kind: "column",
      ranks: FILES,
      files: RANKS,
      spacing: { lateral: 2, depth: 3 },
    };

  function unit(facingDeg: number = 0): IAutoMovieFormationPlacement {
    return {
      id: "block",
      count: COUNT,
      layout: line,
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg,
      seed: 5,
    };
  }

  /** One cue re-forming the unit across its whole window. */
  function reform(
    layout: IAutoMovieFormationDesign["layout"],
  ): IAutoMovieFormationMotion {
    const still: {
      translation: { x: number; y: number; z: number };
      facingOffsetDeg: number;
      spacingScale: { lateral: number; depth: number };
    } = {
      translation: { x: 0, y: 0, z: 0 },
      facingOffsetDeg: 0,
      spacingScale: { lateral: 1, depth: 1 },
    };
    return {
      id: "close-ranks",
      formation: "block",
      action: "hold",
      start: 1,
      end: 3,
      from: still,
      to: still,
      easing: "linear",
      layout,
    };
  }

  /**
   * A crowd can change the arrangement it stands in, not only its spacing.
   *
   * Layout cues blend member positions rather than layout parameters. The first
   * starts at the design and later cues start at the previous completed layout;
   * target dressing participates in the same local point law.
   *
   * Scenarios:
   *
   * 1. Before the cue starts, the selected member stands where the design put it: a
   *    declared re-form does not reach backwards.
   * 2. Halfway through, the selected member stands at the midpoint of its two
   *    places, and the two places are different for the members checked, so a
   *    reader that returned either end lands somewhere the midpoint is not.
   * 3. At the end, every member stands exactly where the target arrangement puts it,
   *    and it stays there after the cue closes rather than snapping back.
   * 4. The blend happens in the unit's own frame: the same re-form under a turned
   *    unit puts each member at the turned image of the unturned midpoint. This
   *    consistency case does not distinguish equivalent fixed-heading blends.
   * 5. A target arrangement that declares its own dressing ends each member on its
   *    dressed place in that arrangement, not on the exact lattice and not with
   *    the designed layout's tolerance, so a finished re-form matches a unit
   *    designed in the target layout.
   * 6. A second layout cue starts from the previous completed arrangement, holds it
   *    in the gap and carries its new arrangement through a later layout-free
   *    cue.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the source layout, target layout, cue interval, fixed-heading consistency, target dressing, and the retention of completed layouts through later cues.
   * @evidence contracts/development/testing.md#behavioral-verification Samples typed layout cues with `sampleFormationMotion` and applies their reform to `formationSlotPosition`. It verifies every slot at the first endpoint, compares the dressed endpoint with a design in the same layout, and reads a second reform before, within, and after its window.
   * @evidence contracts/development/testing.md#independent-expectations Slot 6 occupies (1, 3) in the first line, (0, 6) in the column, and (2, 1) in the final line. The second midpoint must be (1, 3.5) within 1e-12 m. Direct layout calls supply comparison points for the first blend and its dressing, and a quarter turn of the unturned midpoint checks heading consistency.
   */
  test("A crowd can change the arrangement it stands in, not only its spacing", (): void => {
    const cues: IAutoMovieFormationMotion[] = [reform(column)];
    const at: (time: number) => IAutoMovieSampledFormationMotion =
      AutoMovieEnginePopulationFormation.prepareSampleFormationMotion(
        cues,
        "block",
      );
    function placed(
      formation: IAutoMovieFormationPlacement,
      slot: number,
      time: number,
    ): IAutoMovieVector3 {
      return AutoMovieEnginePopulationFormation.formationSlotPosition(
        formation,
        slot,
        at(time).reform,
      );
    }

    const straight: IAutoMovieFormationPlacement = unit();
    function designed(slot: number): IAutoMovieVector3 {
      return AutoMovieEnginePopulationFormation.formationSlotPosition(
        straight,
        slot,
      );
    }
    function target(slot: number): IAutoMovieVector3 {
      return AutoMovieEnginePopulationFormation.formationSlotPosition(
        { ...straight, layout: column },
        slot,
      );
    }

    // A member whose two places differ in both axes, so neither a lateral nor a
    // depth blend alone can produce the midpoint below.
    const SLOT: number = 6;
    const midpoint: { x: number; y: number; z: number } = {
      x: (designed(SLOT).x + target(SLOT).x) / 2,
      y: (designed(SLOT).y + target(SLOT).y) / 2,
      z: (designed(SLOT).z + target(SLOT).z) / 2,
    };

    assert.deepEqual(namedFacts([
        [
          "theTwoArrangementsPutItSomewhereElse",
          (): boolean =>
            nclose(designed(SLOT).x, target(SLOT).x) === false &&
            nclose(designed(SLOT).z, target(SLOT).z) === false,
        ],
        [
          "beforeTheCueItStandsWhereItWasDesigned",
          (): boolean => vclose(placed(straight, SLOT, 0.5), designed(SLOT)),
        ],
        [
          "halfwayItStandsAtTheMidpointOfItsTwoPlaces",
          (): boolean => vclose(placed(straight, SLOT, 2), midpoint),
        ],
        [
          "atTheEndItStandsWhereTheTargetPutsIt",
          (): boolean => vclose(placed(straight, SLOT, 3), target(SLOT)),
        ],
        // Held rather than released: a unit that re-formed has re-formed, and a
        // cue closing is not the unit walking back to its design.
        [
          "afterTheCueItStaysThere",
          (): boolean => vclose(placed(straight, SLOT, 9), target(SLOT)),
        ],
        // Every member, not the one read above: a blend that moved one member and
        // left the rest is not a re-form.
        [
          "everyMemberArrivesInTheTargetArrangement",
          (): boolean =>
            Array.from(
              { length: COUNT },
              (_: unknown, slot: number): number => slot,
            ).every((slot: number): boolean =>
              vclose(placed(straight, slot, 3), target(slot)),
            ),
        ],
      ]), {
        theTwoArrangementsPutItSomewhereElse: true,
        beforeTheCueItStandsWhereItWasDesigned: true,
        halfwayItStandsAtTheMidpointOfItsTwoPlaces: true,
        atTheEndItStandsWhereTheTargetPutsIt: true,
        afterTheCueItStaysThere: true,
        everyMemberArrivesInTheTargetArrangement: true,
      }, "a unit re-forms from where it was designed to where its cue names");

    // A quarter turn, read at the same instant. Stated as a consistency reading
    // and not as a discriminating one: rotation is linear, so blending two turned
    // places and turning one blended place agree here, and what this pins is that
    // the re-form does not quietly pick a different frame for a turned unit. The
    // reading that separates the two frames needs a cue that turns the unit as it
    // re-forms, which is applied a layer up in `placeFormationSlot`.
    const turned: IAutoMovieFormationPlacement = unit(90);
    const turnedMidpoint: { x: number; y: number; z: number } = {
      x: midpoint.z,
      y: midpoint.y,
      z: -midpoint.x,
    };
    assert.deepEqual(namedFacts([
        [
          "aTurnedUnitReFormsAboutItsOwnAxes",
          (): boolean => vclose(placed(turned, SLOT, 2), turnedMidpoint),
        ],
        [
          "andItsEndsAreTheTurnedArrangement",
          (): boolean =>
            vclose(
              placed(turned, SLOT, 3),
              AutoMovieEnginePopulationFormation.formationSlotPosition(
                { ...turned, layout: column },
                SLOT,
              ),
            ),
        ],
      ]), {
        aTurnedUnitReFormsAboutItsOwnAxes: true,
        andItsEndsAreTheTurnedArrangement: true,
      }, "the re-form happens inside the unit, before its heading is applied");

    // The target column carries its own tolerance while the designed line has
    // none, so a member ending on the exact column lattice read the wrong
    // layout's dressing.
    const dressedColumn: IAutoMovieFormationDesign["layout"] = {
      ...column,
      dressing: { lateral: 0.4, depth: 0.6 },
    };
    const dressedCues: IAutoMovieFormationMotion[] = [reform(dressedColumn)];
    const dressed = AutoMovieEnginePopulationFormation.prepareSampleFormationMotion(dressedCues, "block")(
      3,
    );
    function dressedEnd(slot: number): IAutoMovieVector3 {
      return AutoMovieEnginePopulationFormation.formationSlotPosition(
        straight,
        slot,
        dressed.reform,
      );
    }
    assert.deepEqual(namedFacts([
        [
          "everyMemberEndsOnItsDressedTargetPlace",
          (): boolean =>
            Array.from(
              { length: COUNT },
              (_: unknown, slot: number): number => slot,
            ).every((slot: number): boolean =>
              vclose(
                dressedEnd(slot),
                AutoMovieEnginePopulationFormation.formationSlotPosition(
                  { ...straight, layout: dressedColumn },
                  slot,
                ),
              ),
            ),
        ],
        [
          "theDressingMovesMembersOffTheExactTarget",
          (): boolean =>
            Array.from(
              { length: COUNT },
              (_: unknown, slot: number): number => slot,
            ).some(
              (slot: number): boolean =>
                vclose(dressedEnd(slot), target(slot)) === false,
            ),
        ],
      ]), {
        everyMemberEndsOnItsDressedTargetPlace: true,
        theDressingMovesMembersOffTheExactTarget: true,
      }, "a re-form ends on the target arrangement's own dressing");
    const finalLayout: IAutoMovieFormationDesign["layout"] = {
      ...line,
      spacing: { lateral: 4, depth: 1 },
    };
    const secondCue: IAutoMovieFormationMotion = {
      ...reform(finalLayout),
      id: "second",
      start: 4,
      end: 6,
    };
    const holdCue: IAutoMovieFormationMotion = {
      ...reform(column),
      id: "hold-after",
      start: 7,
      end: 8,
    };
    delete holdCue.layout;
    const sequential: IAutoMovieFormationMotion[] = [
      reform(column),
      secondCue,
      holdCue,
    ];
    function sequentialPosition(time: number): {
      x: number;
      y: number;
      z: number;
    } {
      return AutoMovieEnginePopulationFormation.formationSlotPosition(
        straight,
        6,
        AutoMovieEnginePopulationFormation.prepareSampleFormationMotion(sequential, "block")(time).reform,
      );
    }
    for (const time of [3.5, 4])
      assert.ok(vclose(sequentialPosition(time), { x: 0, y: 0, z: 6 }, 1e-12), "gap and second-cue start hold the completed column");
    assert.ok(vclose(sequentialPosition(5), { x: 1, y: 0, z: 3.5 }, 1e-12), "second cue interpolates from the completed layout");
    for (const time of [6, 7.5, 9])
      assert.ok(vclose(sequentialPosition(time), { x: 2, y: 0, z: 1 }, 1e-12), "second target survives completion and layout-free cues");
  });
});

describe("AutoMovieEnginePopulationFormation.formationSlotPosition", (): void => {
  /** A short rank has three files at -4, 0 and 4 m on the formation's X axis. */
  const rank: IAutoMovieFormationPlacement = {
    id: "rank",
    count: 3,
    layout: {
      kind: "line",
      ranks: 1,
      files: 3,
      spacing: { lateral: 4, depth: 3 },
    },
    anchor: { x: 0, y: 0, z: 0 },
    facingDeg: 0,
    seed: 7,
  };

  /**
   * A formation slot applies bounded seeded dressing, yaw and terrain relief.
   *
   * Scenarios:
   *
   * 1. Omitted or zero dressing preserves the lattice. A declared bound produces a
   *    reproducible offset across separate records. Changing the seed varies it.
   * 2. Constant ground keeps the anchor. On sloping ground, the relative height
   *    comes from the turned member's world position and retains clearance.
   * 3. A nonplanar ridge, an uncovered member and a missing anchor datum distinguish
   *    per-member relief from a shared or extrapolated offset.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names seed-based dressing, the relation between unit heading and the world slope, the terrain coverage required at the anchor and member and per-member terrain.
   * @evidence contracts/development/testing.md#behavioral-verification Calls `formationSlotPosition` on a twelve-slot line and a three-slot rank with literal ground records. Cloned inputs check replay, a different seed must move slot zero, and the terrain assertions check absolute placement or preserved staging where a datum is absent.
   * @evidence contracts/development/testing.md#independent-expectations The lattice has X values -4, 0, and 4 m and increases Z by 3 m per rank. Dressing is bounded by 0.25 m laterally and 0.4 m in depth. A quarter turn maps the outer files to Z ±4 m, yielding Y ±2 m on a 0.5 slope within 1e-12 m for rotation roundoff. The ridge samples 4, 5, and 4 m give 4.5 m halfway between adjacent knots.
   */
  test("A formation slot applies bounded seeded dressing, yaw and terrain relief", (): void => {
    const layout: Extract<
      IAutoMovieFormationPlacement["layout"],
      { kind: "line" }
    > = {
      kind: "line",
      ranks: 4,
      files: 3,
      spacing: { lateral: 4, depth: 3 },
    };
    const formation: IAutoMovieFormationPlacement = {
      ...rank,
      count: 12,
      layout,
    };
    const zero: IAutoMovieFormationPlacement = {
      ...formation,
      layout: { ...layout, dressing: { lateral: 0, depth: 0 } },
    };
    const dressed: IAutoMovieFormationPlacement = {
      ...formation,
      layout: { ...layout, dressing: { lateral: 0.25, depth: 0.4 } },
    };
    const lateral: IAutoMovieFormationPlacement = {
      ...formation,
      layout: { ...layout, dressing: { lateral: 0.25, depth: 0 } },
    };
    const replayed: IAutoMovieFormationPlacement = structuredClone(dressed);
    const slots: number[] = Array.from(
      { length: formation.count },
      (_, slot): number => slot,
    );
    for (const slot of slots) {
      const lattice: IAutoMovieVector3 = {
        x: ((slot % 3) - 1) * 4,
        y: 0,
        z: Math.floor(slot / 3) * 3,
      };
      const point: IAutoMovieVector3 =
        AutoMovieEnginePopulationFormation.formationSlotPosition(dressed, slot);
      const laterally: IAutoMovieVector3 =
        AutoMovieEnginePopulationFormation.formationSlotPosition(lateral, slot);
      assert.ok(vclose(
          AutoMovieEnginePopulationFormation.formationSlotPosition(
            formation,
            slot,
          ),
          lattice,
          0,
        ) &&
          vclose(
            AutoMovieEnginePopulationFormation.formationSlotPosition(zero, slot),
            lattice,
            0,
          ) &&
          !vclose(point, lattice, 1e-12) &&
          Math.abs(point.x - lattice.x) <= 0.25 &&
          Math.abs(point.z - lattice.z) <= 0.4 &&
          vclose(
            point,
            AutoMovieEnginePopulationFormation.formationSlotPosition(
              replayed,
              slot,
            ),
            0,
          ) &&
          nclose(laterally.z, lattice.z, 0) &&
          nclose(laterally.x, point.x, 0), `slot ${slot} keeps its lattice without dressing and varies only as authored`);
    }
    assert.ok(!vclose(
        AutoMovieEnginePopulationFormation.formationSlotPosition(dressed, 0),
        AutoMovieEnginePopulationFormation.formationSlotPosition(
          { ...dressed, seed: 8 },
          0,
        ),
        1e-12,
      ), "a different seed changes the same slot's dressing");

    const floor: IAutoMovieWorldSurface = {
      id: "flat",
      polygon: [
        { x: -20, z: -20 },
        { x: 20, z: -20 },
        { x: 20, z: 20 },
        { x: -20, z: 20 },
      ],
      height: { kind: "constant", value: 7.25 },
      walkable: true,
    };
    const ground: IAutoMovieWorldSurface = {
      ...floor,
      height: { kind: "constant", value: 0 },
    };
    const slope: IAutoMovieWorldSurface = {
      ...floor,
      id: "bank",
      height: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0.5 },
    };
    for (const slot of slots) {
      const x: number = ((slot % 3) - 1) * 4;
      const z: number = Math.floor(slot / 3) * 3;
      assert.ok(vclose(
          AutoMovieEnginePopulationFormation.formationSlotPosition(
            { ...formation, ground: [ground] },
            slot,
          ),
          { x, y: 0, z },
          0,
        ) &&
          vclose(
            AutoMovieEnginePopulationFormation.formationSlotPosition(
              { ...formation, ground: [floor] },
              slot,
            ),
            { x, y: 0, z },
            0,
          ) &&
          vclose(
            AutoMovieEnginePopulationFormation.formationSlotPosition(
              { ...formation, ground: [slope] },
              slot,
            ),
            { x, y: z / 2, z },
            0,
          ) &&
          vclose(
            AutoMovieEnginePopulationFormation.formationSlotPosition(
              {
                ...formation,
                ground: [slope],
                anchor: { x: 0, y: 2.5, z: 0 },
              },
              slot,
            ),
            { x, y: z / 2 + 2.5, z },
            0,
          ), `slot ${slot} uses its own slope height and retains any raised clearance`);
    }
    const turned: IAutoMovieFormationPlacement = {
      ...rank,
      ground: [slope],
      facingDeg: 90,
    };
    assert.ok(vclose(
        AutoMovieEnginePopulationFormation.formationSlotPosition(turned, 0),
        { x: 0, y: 2, z: 4 },
        1e-12,
      ) &&
        vclose(
          AutoMovieEnginePopulationFormation.formationSlotPosition(turned, 1),
          { x: 0, y: 0, z: 0 },
          1e-12,
        ) &&
        vclose(
          AutoMovieEnginePopulationFormation.formationSlotPosition(turned, 2),
          { x: 0, y: -2, z: -4 },
          1e-12,
        ) &&
        nclose(
          AutoMovieEnginePopulationFormation.formationSlotPosition(
            { ...turned, facingDeg: 0 },
            0,
          ).y,
          0,
          0,
        ), "the world Z half-slope affects a rotated rank but not an unturned one");

    const ridge: IAutoMovieWorldSurface = {
      ...floor,
      id: "ridge",
      height: {
        kind: "heightfield",
        originX: -4,
        originZ: 0,
        spacingX: 4,
        spacingZ: 10,
        columns: 3,
        rows: 2,
        samples: [4, 5, 4, 4, 5, 4],
      },
    };
    const crest: IAutoMovieFormationPlacement = {
      ...rank,
      layout: {
        kind: "line",
        ranks: 1,
        files: 3,
        spacing: { lateral: 2, depth: 3 },
      },
      anchor: { x: 0, y: 5, z: 0 },
      ground: [ridge],
    };
    assert.ok(nclose(
        AutoMovieEnginePopulationFormation.formationSlotPosition(crest, 0).y,
        4.5,
        0,
      ) &&
        nclose(
          AutoMovieEnginePopulationFormation.formationSlotPosition(crest, 1).y,
          5,
          0,
        ) &&
        nclose(
          AutoMovieEnginePopulationFormation.formationSlotPosition(crest, 2).y,
          4.5,
          0,
        ) &&
        nclose(
          AutoMovieEnginePopulationFormation.formationSlotPosition(
            { ...crest, layout: rank.layout },
            2,
          ).y,
          4,
          0,
        ) &&
        nclose(
          AutoMovieEnginePopulationFormation.formationSlotPosition(
            { ...crest, layout: rank.layout },
            0,
          ).y,
          4,
          0,
        ), "the ridge peaks between symmetric lower files");

    const near: IAutoMovieWorldSurface = {
      ...slope,
      polygon: [
        { x: -20, z: -20 },
        { x: 20, z: -20 },
        { x: 20, z: 4 },
        { x: -20, z: 4 },
      ],
    };
    const distant: IAutoMovieWorldSurface = {
      ...slope,
      polygon: [
        { x: -20, z: 5 },
        { x: 20, z: 5 },
        { x: 20, z: 20 },
        { x: -20, z: 20 },
      ],
    };
    assert.ok(nclose(
        AutoMovieEnginePopulationFormation.formationSlotPosition(
          { ...formation, ground: [near] },
          3,
        ).y,
        1.5,
        0,
      ) &&
        nclose(
          AutoMovieEnginePopulationFormation.formationSlotPosition(
            { ...formation, ground: [near] },
            6,
          ).y,
          0,
          0,
        ) &&
        nclose(
          AutoMovieEnginePopulationFormation.formationSlotPosition(
            {
              ...formation,
              ground: [distant],
              anchor: { x: 0, y: 1.5, z: 0 },
            },
            6,
          ).y,
          1.5,
          0,
        ) &&
        nclose(
          AutoMovieEnginePopulationFormation.formationSlotPosition(
            {
              ...formation,
              ground: [floor],
              anchor: { x: 0, y: 0.75, z: 40 },
            },
            0,
          ).y,
          0.75,
          0,
        ), "covered slots rise, while missing ground or a missing datum preserves staging");
  });
});

describe("AutoMovieEnginePopulationFormation.compileFormationStageMarks", (): void => {
  const design: IAutoMovieFormationDesign = {
    id: "band",
    model: "performer",
    count: 4,
    layout: {
      kind: "line",
      ranks: 2,
      files: 2,
      spacing: { lateral: 2, depth: 3 },
    },
    anchor: { x: 10, y: 2, z: 20 },
    facingDeg: 90,
    seed: 7,
    capabilities: [],
    heroOverrides: [{ slot: 3, actor: "leader" }],
  };

  const first: IAutoMovieFormationStageMarkSet = {
    id: "open",
    start: 1,
    end: 3,
    marks: [{ slot: 0, lateral: -2, depth: 4, facingOffsetDeg: 45 }],
  };

  const second: IAutoMovieFormationStageMarkSet = {
    id: "close",
    start: 4,
    end: 6,
    easing: "easeIn",
    marks: [
      { slot: 0, lateral: -3, depth: 6 },
      { slot: 1, lateral: 1, depth: 3 },
    ],
  };

  /**
   * A quarter-turned ensemble holds the correct individual marks through multiple
   * sets. A mark is a point from the unit anchor, distinct from the displacement
   * the member channel stores.
   *
   * Scenarios:
   *
   * 1. A rotated unit travels between absolute marks, holds through a gap, and
   *    retains the last assigned facing when the next mark omits it.
   * 2. A late joiner, an unset slot and a separately rotated block keep their own
   *    rest placement.
   * 3. Compiled cues and raw shared-slot cues enter an ordinary shot. Invalid slots
   *    fail through both compilation and raw cue admission.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Distinguishes anchor-relative marks from slot displacement. Held marks, late assignments, block orientation and raw and compiled shot admission have separate cases.
   * @evidence contracts/development/testing.md#behavioral-verification Compiles typed mark sets and places the resulting slots through the public formation pipeline. It checks compiled and independently authored cue admission, the actual reading of a valid shared cue, and located refusal of empty, repeated or out-of-range raw slot lists. The compiler refusals include conflicting sets and promoted or out-of-range slots.
   * @evidence contracts/development/testing.md#independent-expectations At 90-degree yaw the first mark lies at (14, 2, 22), the second at (16, 2, 23). Halfway time advances by one-half with linear easing and one-quarter with ease-in. A retained 45-degree offset gives facing 135 degrees. The raw group names only slots 0 and 2, and only those two read the destination. A unique slot below count is required for each slot.
   */
  test("A quarter-turned ensemble holds the correct individual marks through multiple sets", (): void => {
    const motions = AutoMovieEnginePopulationFormation.compileFormationStageMarks(
      design,
      [first, second],
    );
    function at(
      slot: number,
      time: number,
      unitDesign: IAutoMovieFormationDesign = design,
      cues: typeof motions = motions,
    ): IAutoMovieFormationSlotPlacement {
      const unit = AutoMovieEnginePopulationFormation.prepareSampleFormationMotion(
        [],
        unitDesign.id,
      );
      const member = AutoMovieEnginePopulationFormation.prepareSampleFormationSlotMotion(
        cues,
        unitDesign.id,
        slot,
      );
      const place = AutoMovieEnginePopulationFormation.preparePlaceFormationSlot(
        unitDesign.anchor,
        unitDesign.facingDeg,
      );
      return place(unit(time))({
        position: AutoMovieEnginePopulationFormation.formationSlotPosition(
          unitDesign,
          slot,
        ),
        facingDeg: unitDesign.facingDeg,
        member: member(time),
      });
    }

    const epsilon: number = 1e-12;
    const rest: IAutoMovieVector3 = { x: 10, y: 2, z: 21 };
    const opened: IAutoMovieVector3 = { x: 14, y: 2, z: 22 };
    const closed: IAutoMovieVector3 = { x: 16, y: 2, z: 23 };
    const final: IAutoMovieFormationSlotPlacement = at(0, 7);

    /** Compute the point at a specified fraction of a straight displacement. */
    function along(
      from: IAutoMovieVector3,
      to: IAutoMovieVector3,
      fraction: number,
    ): IAutoMovieVector3 {
      return {
        x: from.x + fraction * (to.x - from.x),
        y: from.y + fraction * (to.y - from.y),
        z: from.z + fraction * (to.z - from.z),
      };
    }

    const travel: readonly [string, number, IAutoMovieVector3][] = [
      ["rest before first set", 0, rest],
      ["linear halfway", 2, along(rest, opened, 0.5)],
      ["first mark holds in gap", 3.5, opened],
      ["second set starts from first mark", 4, opened],
      ["eased second set", 5, along(opened, closed, 0.25)],
    ];
    for (const [label, seconds, expected] of travel)
      assert.ok(vclose(at(0, seconds).position, expected, epsilon), label);
    assert.ok(vclose(final.position, closed, epsilon) &&
        nclose(final.facingDeg, 135, epsilon), "second mark and prior facing hold after finishing");
    assert.ok(vclose(at(1, 3).position, { x: 10, y: 2, z: 19 }, epsilon), "second slot before assignment");
    assert.ok(vclose(at(1, 6).position, { x: 13, y: 2, z: 19 }, epsilon), "second slot at exact endpoint");
    assert.ok(vclose(at(2, 7).position, { x: 13, y: 2, z: 21 }, epsilon), "untouched rear slot");

    const blocked: IAutoMovieFormationDesign = {
      ...design,
      blocks: [
        {
          layout: design.layout,
          count: design.count,
          offset: { lateral: 2, depth: 5 },
          facing: 90,
        },
      ],
    };
    const blockedMotion =
      AutoMovieEnginePopulationFormation.compileFormationStageMarks(blocked, [
        { ...first, marks: [{ slot: 0, lateral: 3, depth: 8 }] },
      ]);
    assert.ok(vclose(
        at(0, 0, blocked, blockedMotion).position,
        { x: 16, y: 2, z: 18 },
        epsilon,
      ) &&
        vclose(
          at(0, 2, blocked, blockedMotion).position,
          { x: 17, y: 2, z: 17.5 },
          epsilon,
        ) &&
        vclose(
          at(0, 3, blocked, blockedMotion).position,
          { x: 18, y: 2, z: 17 },
          epsilon,
        ), "a turned block reaches its absolute mark from its own rest position");

    const admit = AutoMovieEngineMotionValidation.validateAutoMovieFormationSlotMotions;
    const shot: Parameters<typeof admit>[0] = {
      id: "field",
      durationSeconds: 8,
      participants: [{ id: design.id, kind: "formation" }],
    };
    const formations: Parameters<typeof admit>[1]["formations"] = [
      {
        id: design.id,
        count: design.count,
        heroes: [
          {
            slot: 3,
            actor: "leader",
            transform: AutoMovieEngineTransform.identity(),
          },
        ],
      },
    ];
    assert.deepEqual(admit(shot, { formations, formationSlotMotions: motions }), [], "ordinary shot cue admission");
    const raw: IAutoMovieFormationSlotMotion = {
      ...motions[0]!,
      id: "group",
      slots: [0, 2],
    };
    assert.deepEqual(admit(shot, { formations, formationSlotMotions: [raw] }), [], "a raw cue can name two unique anonymous slots");
    function read(slot: number) {
      return AutoMovieEnginePopulationFormation.prepareSampleFormationSlotMotion(
        [raw],
        design.id,
        slot,
      )(raw.end);
    }
    assert.ok(read(0) === raw.to &&
        read(2) === raw.to &&
        vclose(read(1).offset, { x: 0, y: 0, z: 0 }, 0), "the two named slots alone hold the authored destination");
    for (const slots of [[Infinity], [-1], [design.count], [0, 0], []]) {
      const diagnostics = admit(shot, {
        formations,
        formationSlotMotions: [{ ...raw, slots }],
      });
      assert.ok(diagnostics.length === 1 &&
          diagnostics[0]!.category === "error" &&
          diagnostics[0]!.target === "shot:field" &&
          diagnostics[0]!.message.includes(
            `formationSlotMotion:group.slots must name at least one unique slot inside 0..${design.count - 1}`,
          ), `raw cue slot refusal: ${slots.join(", ")}`);
    }

    const mark = first.marks[0]!;
    const refused: readonly IAutoMovieFormationStageMarkSet[][] = [
      [first, { ...second, id: first.id }],
      [{ ...first, start: -1 }],
      [first, { ...second, start: 2 }],
      [{ ...first, marks: [] }],
      [{ ...first, marks: [mark, mark] }],
      [{ ...first, marks: [{ ...mark, slot: 4 }] }],
      [{ ...first, marks: [{ ...mark, slot: 3 }] }],
    ];
    for (const [index, sets] of refused.entries())
      assert.ok(throwsError(() =>
          AutoMovieEnginePopulationFormation.compileFormationStageMarks(
            design,
            sets,
          ),
        ), `malformed stage marks ${index}`);
  });
});
