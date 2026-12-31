import assert from "node:assert/strict";
import { namedFacts, nclose, vclose } from "@automovie/config";
import { IAutoMoviePopulationDesign, IAutoMovieFormationMotion, type IAutoMoviePopulationPlacement, type IAutoMovieFormationSlotMotion, type IAutoMovieFormationSlotPlacement, type IAutoMovieFormationStageMarkSet, type IAutoMovieSampledFormationMotion, IAutoMovieVector3, type IAutoMovieWorldSurface } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieGeometryPopulationFormation } from "./AutoMovieGeometryPopulationFormation";

describe("AutoMovieGeometryPopulationFormation reform", (): void => {
  const FILES: number = 4;

  const RANKS: number = 3;

  const COUNT: number = FILES * RANKS;

  /** Three ranks of four, the arrangement the unit is designed in. */
  const line: Extract<IAutoMoviePopulationDesign["layout"], { kind: "grid" }> = {
    kind: "grid",
    rows: RANKS,
    columns: FILES,
    spacing: { x: 2, z: 3 },
  };

  /**
   * The same twelve as four ranks of three, seated the other way round.
   *
   * It fills its columns before its rows where the design fills its rows before
   * its columns, so no member keeps its place: this is a re-arrangement and not the
   * same arrangement at another spacing, which is what makes the midpoints below
   * readings of the blend rather than of a scale.
   */
  const column: Extract<IAutoMoviePopulationDesign["layout"], { kind: "grid" }> =
    {
      kind: "grid",
      order: "columns",
      rows: FILES,
      columns: RANKS,
      spacing: { x: 2, z: 3 },
    };

  function unit(facingDeg: number = 0): IAutoMoviePopulationPlacement {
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
    layout: IAutoMoviePopulationDesign["layout"],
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
   */
  test("A crowd can change the arrangement it stands in, not only its spacing", (): void => {
    const api = AutoMovieGeometryPopulationFormation;
    const reader = api.prepareSampleFormationMotion([reform(column)], "block");
    const design: IAutoMoviePopulationPlacement = {
      ...unit(37),
      ground: [{
        id: "slope", walkable: true,
        polygon: [{ x: -20, z: -20 }, { x: 20, z: -20 }, { x: 20, z: 20 }, { x: -20, z: 20 }],
        height: { kind: "plane", originHeight: 0, slopeX: 0.5, slopeZ: 0.25 },
      }],
    };
    assert.throws(() => api.formationSlotPosition({
      ...design, layout: { kind: "explicit", transforms: [] },
    }, 1), /has no place/);
    const slots = reader.prepareSlots(design);
    for (let slot = 0; slot < COUNT; ++slot) {
      const rest = slots.rest(slot);
      const member = slots.prepareMember(slot, rest);
      assert.deepEqual(member(null), rest);
      for (const time of [0, 1, 1.5, 2.5, 3, 4]) {
        const pose = reader.sample(time);
        const expected = api.formationSlotPosition(design, slot, reader(time).reform);
        assert.deepEqual(slots.rest(slot, reader(time).reform), expected);
        assert.deepEqual(member(pose.arrangement), expected);
      }
    }
    const cues: IAutoMovieFormationMotion[] = [reform(column)];
    const at: (time: number) => IAutoMovieSampledFormationMotion =
      AutoMovieGeometryPopulationFormation.prepareSampleFormationMotion(
        cues,
        "block",
      );
    function placed(
      formation: IAutoMoviePopulationPlacement,
      slot: number,
      time: number,
    ): IAutoMovieVector3 {
      return AutoMovieGeometryPopulationFormation.formationSlotPosition(
        formation,
        slot,
        at(time).reform,
      );
    }

    const straight: IAutoMoviePopulationPlacement = unit();
    function designed(slot: number): IAutoMovieVector3 {
      return AutoMovieGeometryPopulationFormation.formationSlotPosition(
        straight,
        slot,
      );
    }
    function target(slot: number): IAutoMovieVector3 {
      return AutoMovieGeometryPopulationFormation.formationSlotPosition(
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
            nclose(designed(SLOT).x, target(SLOT).x, 1e-6) === false &&
            nclose(designed(SLOT).z, target(SLOT).z, 1e-6) === false,
        ],
        [
          "beforeTheCueItStandsWhereItWasDesigned",
          (): boolean => vclose(placed(straight, SLOT, 0.5), designed(SLOT), 1e-6),
        ],
        [
          "halfwayItStandsAtTheMidpointOfItsTwoPlaces",
          (): boolean => vclose(placed(straight, SLOT, 2), midpoint, 1e-6),
        ],
        [
          "atTheEndItStandsWhereTheTargetPutsIt",
          (): boolean => vclose(placed(straight, SLOT, 3), target(SLOT), 1e-6),
        ],
        // Held rather than released: a unit that re-formed has re-formed, and a
        // cue closing is not the unit walking back to its design.
        [
          "afterTheCueItStaysThere",
          (): boolean => vclose(placed(straight, SLOT, 9), target(SLOT), 1e-6),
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
              vclose(placed(straight, slot, 3), target(slot), 1e-6),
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
    const turned: IAutoMoviePopulationPlacement = unit(90);
    const turnedMidpoint: { x: number; y: number; z: number } = {
      x: midpoint.z,
      y: midpoint.y,
      z: -midpoint.x,
    };
    assert.deepEqual(namedFacts([
        [
          "aTurnedUnitReFormsAboutItsOwnAxes",
          (): boolean => vclose(placed(turned, SLOT, 2), turnedMidpoint, 1e-6),
        ],
        [
          "andItsEndsAreTheTurnedArrangement",
          (): boolean =>
            vclose(
              placed(turned, SLOT, 3),
              AutoMovieGeometryPopulationFormation.formationSlotPosition(
                { ...turned, layout: column },
                SLOT,
              ),
              1e-6,
            ),
        ],
      ]), {
        aTurnedUnitReFormsAboutItsOwnAxes: true,
        andItsEndsAreTheTurnedArrangement: true,
      }, "the re-form happens inside the unit, before its heading is applied");

    // The target column carries its own tolerance while the designed line has
    // none, so a member ending on the exact column lattice read the wrong
    // layout's dressing.
    const dressedColumn: IAutoMoviePopulationDesign["layout"] = {
      ...column,
      dressing: { x: 0.4, z: 0.6 },
    };
    const dressedCues: IAutoMovieFormationMotion[] = [reform(dressedColumn)];
    const dressed = AutoMovieGeometryPopulationFormation.prepareSampleFormationMotion(dressedCues, "block")(
      3,
    );
    function dressedEnd(slot: number): IAutoMovieVector3 {
      return AutoMovieGeometryPopulationFormation.formationSlotPosition(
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
                AutoMovieGeometryPopulationFormation.formationSlotPosition(
                  { ...straight, layout: dressedColumn },
                  slot,
                ),
                1e-6,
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
                vclose(dressedEnd(slot), target(slot), 1e-6) === false,
            ),
        ],
      ]), {
        everyMemberEndsOnItsDressedTargetPlace: true,
        theDressingMovesMembersOffTheExactTarget: true,
      }, "a re-form ends on the target arrangement's own dressing");
    const finalLayout: IAutoMoviePopulationDesign["layout"] = {
      ...line,
      spacing: { x: 4, z: 1 },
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
      return AutoMovieGeometryPopulationFormation.formationSlotPosition(
        straight,
        6,
        AutoMovieGeometryPopulationFormation.prepareSampleFormationMotion(sequential, "block")(time).reform,
      );
    }
    for (const time of [3.5, 4])
      assert.ok(vclose(sequentialPosition(time), { x: 0, y: 0, z: 6 }, 1e-12), "gap and second-cue start hold the completed column");
    assert.ok(vclose(sequentialPosition(5), { x: 1, y: 0, z: 3.5 }, 1e-12), "second cue interpolates from the completed layout");
    for (const time of [6, 7.5, 9])
      assert.ok(vclose(sequentialPosition(time), { x: 2, y: 0, z: 1 }, 1e-12), "second target survives completion and layout-free cues");
  });
});

describe("AutoMovieGeometryPopulationFormation.formationSlotPosition", (): void => {
  /** A short rank has three files at -4, 0 and 4 m on the formation's X axis. */
  const rank: IAutoMoviePopulationPlacement = {
    id: "rank",
    count: 3,
    layout: {
      kind: "grid",
      rows: 1,
      columns: 3,
      spacing: { x: 4, z: 3 },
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
   */
  test("A formation slot applies bounded seeded dressing, yaw and terrain relief", (): void => {
    const layout: Extract<
      IAutoMoviePopulationPlacement["layout"],
      { kind: "grid" }
    > = {
      kind: "grid",
      rows: 4,
      columns: 3,
      spacing: { x: 4, z: 3 },
    };
    const formation: IAutoMoviePopulationPlacement = {
      ...rank,
      count: 12,
      layout,
    };
    const zero: IAutoMoviePopulationPlacement = {
      ...formation,
      layout: { ...layout, dressing: { x: 0, z: 0 } },
    };
    const dressed: IAutoMoviePopulationPlacement = {
      ...formation,
      layout: { ...layout, dressing: { x: 0.25, z: 0.4 } },
    };
    const lateral: IAutoMoviePopulationPlacement = {
      ...formation,
      layout: { ...layout, dressing: { x: 0.25, z: 0 } },
    };
    const replayed: IAutoMoviePopulationPlacement = structuredClone(dressed);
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
        AutoMovieGeometryPopulationFormation.formationSlotPosition(dressed, slot);
      const laterally: IAutoMovieVector3 =
        AutoMovieGeometryPopulationFormation.formationSlotPosition(lateral, slot);
      assert.ok(vclose(
          AutoMovieGeometryPopulationFormation.formationSlotPosition(
            formation,
            slot,
          ),
          lattice,
          0,
        ) &&
          vclose(
            AutoMovieGeometryPopulationFormation.formationSlotPosition(zero, slot),
            lattice,
            0,
          ) &&
          !vclose(point, lattice, 1e-12) &&
          Math.abs(point.x - lattice.x) <= 0.25 &&
          Math.abs(point.z - lattice.z) <= 0.4 &&
          vclose(
            point,
            AutoMovieGeometryPopulationFormation.formationSlotPosition(
              replayed,
              slot,
            ),
            0,
          ) &&
          nclose(laterally.z, lattice.z, 0) &&
          nclose(laterally.x, point.x, 0), `slot ${slot} keeps its lattice without dressing and varies only as authored`);
    }
    assert.ok(!vclose(
        AutoMovieGeometryPopulationFormation.formationSlotPosition(dressed, 0),
        AutoMovieGeometryPopulationFormation.formationSlotPosition(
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
          AutoMovieGeometryPopulationFormation.formationSlotPosition(
            { ...formation, ground: [ground] },
            slot,
          ),
          { x, y: 0, z },
          0,
        ) &&
          vclose(
            AutoMovieGeometryPopulationFormation.formationSlotPosition(
              { ...formation, ground: [floor] },
              slot,
            ),
            { x, y: 0, z },
            0,
          ) &&
          vclose(
            AutoMovieGeometryPopulationFormation.formationSlotPosition(
              { ...formation, ground: [slope] },
              slot,
            ),
            { x, y: z / 2, z },
            0,
          ) &&
          vclose(
            AutoMovieGeometryPopulationFormation.formationSlotPosition(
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
    const turned: IAutoMoviePopulationPlacement = {
      ...rank,
      ground: [slope],
      facingDeg: 90,
    };
    assert.ok(vclose(
        AutoMovieGeometryPopulationFormation.formationSlotPosition(turned, 0),
        { x: 0, y: 2, z: 4 },
        1e-12,
      ) &&
        vclose(
          AutoMovieGeometryPopulationFormation.formationSlotPosition(turned, 1),
          { x: 0, y: 0, z: 0 },
          1e-12,
        ) &&
        vclose(
          AutoMovieGeometryPopulationFormation.formationSlotPosition(turned, 2),
          { x: 0, y: -2, z: -4 },
          1e-12,
        ) &&
        nclose(
          AutoMovieGeometryPopulationFormation.formationSlotPosition(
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
    const crest: IAutoMoviePopulationPlacement = {
      ...rank,
      layout: {
        kind: "grid",
        rows: 1,
        columns: 3,
        spacing: { x: 2, z: 3 },
      },
      anchor: { x: 0, y: 5, z: 0 },
      ground: [ridge],
    };
    assert.ok(nclose(
        AutoMovieGeometryPopulationFormation.formationSlotPosition(crest, 0).y,
        4.5,
        0,
      ) &&
        nclose(
          AutoMovieGeometryPopulationFormation.formationSlotPosition(crest, 1).y,
          5,
          0,
        ) &&
        nclose(
          AutoMovieGeometryPopulationFormation.formationSlotPosition(crest, 2).y,
          4.5,
          0,
        ) &&
        nclose(
          AutoMovieGeometryPopulationFormation.formationSlotPosition(
            { ...crest, layout: rank.layout },
            2,
          ).y,
          4,
          0,
        ) &&
        nclose(
          AutoMovieGeometryPopulationFormation.formationSlotPosition(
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
        AutoMovieGeometryPopulationFormation.formationSlotPosition(
          { ...formation, ground: [near] },
          3,
        ).y,
        1.5,
        0,
      ) &&
        nclose(
          AutoMovieGeometryPopulationFormation.formationSlotPosition(
            { ...formation, ground: [near] },
            6,
          ).y,
          0,
          0,
        ) &&
        nclose(
          AutoMovieGeometryPopulationFormation.formationSlotPosition(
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
          AutoMovieGeometryPopulationFormation.formationSlotPosition(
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

describe("AutoMovieGeometryPopulationFormation.compileFormationStageMarks", (): void => {
  const design: IAutoMoviePopulationDesign = {
    id: "band",
    model: "performer",
    count: 4,
    layout: {
      kind: "grid",
      rows: 2,
      columns: 2,
      spacing: { x: 2, z: 3 },
    },
    anchor: { x: 10, y: 2, z: 20 },
    facingDeg: 90,
    seed: 7,
    heroes: [{ slot: 3, actor: "leader" }],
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
   * 3. A shared cue moves only its named slots. Wrong marks are told, and every
   *    mark that can be played is kept.
   */
  test("A quarter-turned ensemble holds the correct individual marks through multiple sets", (): void => {
    const compile = AutoMovieGeometryPopulationFormation.compileFormationStageMarks;
    const answer = compile(design, [first, second]);
    assert.ok(answer.success);
    const motions = answer.value;
    function at(
      slot: number,
      time: number,
      unitDesign: IAutoMoviePopulationDesign = design,
      cues: typeof motions = motions,
    ): IAutoMovieFormationSlotPlacement {
      const unit = AutoMovieGeometryPopulationFormation.prepareSampleFormationMotion(
        [],
        unitDesign.id,
      );
      const member = AutoMovieGeometryPopulationFormation.prepareSampleFormationSlotMotion(
        cues,
        unitDesign.id,
        slot,
      );
      const place = AutoMovieGeometryPopulationFormation.preparePlaceFormationSlot(
        unitDesign.anchor,
        unitDesign.facingDeg,
      );
      return place(unit(time))({
        position: AutoMovieGeometryPopulationFormation.formationSlotPosition(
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

    const blocked: IAutoMoviePopulationDesign = {
      ...design,
      blocks: [
        {
          layout: design.layout,
          count: design.count,
          offset: { x: 2, z: 5 },
          facing: 90,
        },
      ],
    };
    const { value: blockedMotion } = compile(blocked, [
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

    const raw: IAutoMovieFormationSlotMotion = {
      ...motions[0]!,
      id: "group",
      slots: [0, 2],
    };
    function read(slot: number) {
      return AutoMovieGeometryPopulationFormation.prepareSampleFormationSlotMotion(
        [raw],
        design.id,
        slot,
      )(raw.end);
    }
    assert.ok(read(0) === raw.to &&
        read(2) === raw.to &&
        vclose(read(1).offset, { x: 0, y: 0, z: 0 }, 0), "the two named slots alone hold the authored destination");

    const mark = first.marks[0]!;
    // Each wrong sheet, the place that is told, and the cues that are left: id, start and end.
    const wrong: readonly [IAutoMovieFormationStageMarkSet[], string, [string, number, number][]][] = [
      [[first, { ...second, id: first.id }], "sets[1].id",
        [["open.slot.0", 1, 3], ["open.1.slot.0", 4, 6], ["open.1.slot.1", 4, 6]]],
      [[{ ...first, start: -1 }], "sets[0].start", [["open.slot.0", 0, 3]]],
      [[first, { ...second, start: 2 }], "sets[1].start",
        [["open.slot.0", 1, 3], ["close.slot.0", 3, 6], ["close.slot.1", 3, 6]]],
      [[{ ...first, end: 1 }, second], "sets[0].end", [["close.slot.0", 4, 6], ["close.slot.1", 4, 6]]],
      [[{ ...first, marks: [] }], "sets[0].marks", []],
      [[{ ...first, marks: [mark, mark] }], "sets[0].marks[1].slot", [["open.slot.0", 1, 3]]],
      [[{ ...first, marks: [{ ...mark, slot: 4 }] }], "sets[0].marks[0].slot", []],
      [[{ ...first, marks: [{ ...mark, slot: 3 }, mark] }], "sets[0].marks[0].slot", [["open.slot.0", 1, 3]]],
    ];
    for (const [sets, path, kept] of wrong) {
      const found = compile(design, sets);
      assert.ok(!found.success, path);
      assert.deepEqual(found.errors.map((error) => error.path), [`$input.${path}`]);
      assert.deepEqual(found.value.map(({ id, start, end }) => [id, start, end]), kept);
    }
  });
});

test("formation controls compare all transformed corners and the low-detail fallback", () => {
  const api = AutoMovieGeometryPopulationFormation;
  const anchor = { x: -2, y: 3, z: 4 };
  const box = { min: { x: -4, y: -2, z: 0 }, max: { x: 1, y: 3, z: 8 } };
  const state = {
    translation: { x: 1, y: 2, z: 3 }, facingOffsetDeg: -28,
    tilt: { x: 0.6, y: 0, z: 0, w: 0.8 },
    spacingScale: { lateral: 1.5, depth: 0.7 },
  };
  const place = api.preparePlaceFormationSlot(anchor, 0)({ ...state, facingOffsetDeg: 90, tilt: { x: 0, y: 0, z: 0, w: 1 } });
  const placed = place({
    position: { x: 0, y: 3, z: 14 }, facingDeg: 5,
    member: { offset: { x: 1, y: 2, z: 3 }, facingOffsetDeg: 10, present: true },
  });
  assert.ok(vclose(placed.position, { x: 9, y: 7, z: 3 }, 1e-12));
  assert.equal(placed.facingDeg, 105);
  const bounds = api.prepareTransformFormationBounds(box, anchor, 37)(state);
  const transform = api.prepareTransformFormationPoints(anchor, 37)(state);
  const corners: IAutoMovieVector3[] = [];
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) {
        const point = { x, y, z };
        const actual = transform(point);
        const one = api.prepareTransformFormationPoint(point, anchor, 37)(state);
        for (const axis of ["x", "y", "z"] as const)
          assert.ok(Math.abs(actual[axis] - one[axis]) < 1e-12);
        corners.push(actual);
      }
  for (const axis of ["x", "y", "z"] as const) {
    const values = corners.map((p) => p[axis]);
    assert.ok(Math.abs(bounds.min[axis] - Math.min(...values)) < 1e-12);
    assert.ok(Math.abs(bounds.max[axis] - Math.max(...values)) < 1e-12);
  }
  const lod = [
    { tier: "high", minimumPixels: 50, deadband: 0 },
    { tier: "low", minimumPixels: 10, deadband: 0 },
  ] as const;
  assert.equal(api.selectFormationLod({ lod, projectedPixels: 1, previous: null }).lod, lod[1]);
});

test("formation controls share slot selection and retain tied cues by id", () => {
  const api = AutoMovieGeometryPopulationFormation;
  const from = { offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0, present: true };
  const first: IAutoMovieFormationSlotMotion = {
    id: "a", formation: "unit", slots: [1, 2, 2], start: 1, end: 3, from,
    to: { ...from, offset: { x: 4, y: 0, z: 0 }, present: false }, easing: "linear",
  };
  const last = { ...first, id: "z", end: 4, to: { ...first.to, facingOffsetDeg: 90 } };
  let reads = 0;
  const input = new Proxy([last, first], {
    get(target, key, receiver) {
      if (key === "0" || key === "1") ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const batch = api.prepareSampleFormationSlotMotions(input, "unit", [1, 2]);
  assert.equal(reads, 2);
  for (const slot of [1, 2]) {
    const single = api.prepareSampleFormationSlotMotion([last, first], "unit", slot);
    for (const t of [0, 1, 2, 3, 4, 10])
      assert.deepEqual(batch(slot)(t), single(t));
    assert.equal(batch(slot)(2).facingOffsetDeg, 0);
    assert.equal(batch(slot)(2).offset.x, 2);
    assert.equal(batch(slot)(3).present, true);
    assert.equal(batch(slot)(4).present, false);
    assert.equal(batch(slot)(10), last.to);
  }
  assert.equal(batch(0)(10).present, true);
  const shared = reads;
  for (const slot of [1, 2]) api.prepareSampleFormationSlotMotion(input, "unit", slot);
  assert.equal(reads - shared, 2 * shared);
  assert.equal(reads, 6);
});

test("formation controls distinguish cadence order from pose order, gaps and overlaps", () => {
  const api = AutoMovieGeometryPopulationFormation;
  const from = {
    translation: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0,
    spacingScale: { lateral: 1, depth: 1 },
  };
  const march: IAutoMovieFormationMotion = {
    id: "z", formation: "unit", motion: "walk", start: 1, end: 3, from,
    to: { ...from, translation: { x: 4, y: 0, z: 0 } }, easing: "linear",
  };
  const shorter = { ...march, id: "a", end: 2, to: from };
  const cues = [march, shorter];
  const pose = api.prepareSampleFormationMotion(cues, "unit");
  assert.equal(pose(1.5).translation.x, 0);
  assert.equal(pose(4), pose(5));
  const floor = Math.floor;
  for (const count of [16, 32]) {
    const timeline = api.prepareSampleFormationMotion(
      Array.from({ length: count }, (_, i) =>
        ({ ...march, id: String(i), start: 3 * i, end: 3 * i + 2 })),
      "unit",
    );
    let probes = 0;
    try {
      Math.floor = (x) => { ++probes; return floor(x); };
      const sample = timeline(count * 3);
      assert.equal(sample.translation.x, 4);
    } finally {
      Math.floor = floor;
    }
    assert.ok(probes > 0 && probes <= Math.log2(count) + 1 && probes < count);
  }
  const cadence = api.prepareFormationMotionSegments(cues, "unit");
  assert.deepEqual(cadence(3).map((s) => s.distance), [0, 4, 0]);
  let calls = 0;
  const fold = cadence.prepareFold(0, (sum, s) => { ++calls; return sum + s.distance; });
  for (const time of [0, 1, 1.5, 2.5, 3, 6]) {
    const all = cadence(time);
    calls = 0;
    assert.equal(fold(time), all.reduce((sum, s) => sum + s.distance, 0));
    assert.ok(calls <= all.length);
  }
  for (const easing of ["linear", "easeIn", "easeOut", "easeInOut", "step"] as const) {
    const read = api.prepareFormationMotionSegments([
      { ...march, easing }, { ...shorter, start: 5, end: 6 },
    ], "unit");
    assert.deepEqual(read(4).at(-1), { motion: "walk", seconds: 1, distance: 0, turn: 0 });
    let previous = 0;
    for (let i = 0; i <= 16; ++i) {
      const distance = read(1 + i / 8).reduce((sum, s) => sum + s.distance, 0);
      assert.ok(distance >= previous && distance <= 4);
      previous = distance;
    }
    assert.equal(previous, 4);
  }
});
