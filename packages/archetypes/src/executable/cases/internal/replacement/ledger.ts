/** One implemented replacement fixture with its inventory mapping. */
export interface IReplacementFixture {
  readonly id: string;
  readonly target: string | null;
  readonly originalCall: { readonly module: string; readonly exportName: string; readonly method: string } | null;
  readonly currentCall: { readonly module: string; readonly exportName: string; readonly method: string };
  readonly valid: true;
  readonly faulty: boolean;
  readonly seed?: number;
  readonly criteria: readonly ("solids" | "bounds" | "ports" | "controls" | "couplings" | "masses" | "clearances" | "findings" | "slot" | "symbolic" | "detail" | "finish" | "scaling")[];
}

/**
 * Replacement fixtures implemented in this campaign section.
 *
 * This is the seed of the replacement ledger; the inventory records remain the source for the
 * full 603-target / 1,127-row / 1,335-original-variant accounting. Uncovered records stay open
 * in the implementation log until their fixtures are added.
 */
export const REPLACEMENT_FIXTURES: readonly IReplacementFixture[] = [
  {
    id: "ashtray-colour-edit",
    target: "AC36:Ashtray",
    originalCall: { module: "models/props/household/AutoMovieArchetypeAshtray.ts", exportName: "AutoMovieArchetypeAshtray", method: "create" },
    currentCall: { module: "templates/props/AutoMovieArchetypeAshtray.ts", exportName: "AutoMovieArchetypeAshtray", method: "part" },
    valid: true,
    faulty: true,
    criteria: ["solids", "bounds", "masses", "finish", "findings"],
  },
  {
    id: "ashtray-symbolic-diameter",
    target: "AC36:Ashtray",
    originalCall: { module: "models/props/household/AutoMovieArchetypeAshtray.ts", exportName: "AutoMovieArchetypeAshtray", method: "create" },
    currentCall: { module: "templates/props/AutoMovieArchetypeAshtray.ts", exportName: "AutoMovieArchetypeAshtray", method: "part" },
    valid: true,
    faulty: false,
    criteria: ["symbolic", "bounds", "masses"],
  },
  {
    id: "banknote-colour-edit",
    target: "AC37:Banknote",
    originalCall: { module: "models/props/equipment/AutoMovieArchetypeBanknote.ts", exportName: "AutoMovieArchetypeBanknote", method: "create" },
    currentCall: { module: "templates/props/AutoMovieArchetypeBanknote.ts", exportName: "AutoMovieArchetypeBanknote", method: "part" },
    valid: true,
    faulty: true,
    criteria: ["solids", "bounds", "masses", "finish", "findings"],
  },
  {
    id: "door-colour-edit",
    target: "AC32:Door",
    originalCall: { module: "models/architecture/building/AutoMovieArchetypeDoor.ts", exportName: "AutoMovieArchetypeDoor", method: "create" },
    currentCall: { module: "templates/architecture/AutoMovieArchetypeDoor.ts", exportName: "AutoMovieArchetypeDoor", method: "part" },
    valid: true,
    faulty: true,
    criteria: ["solids", "bounds", "masses", "finish", "findings"],
  },
  {
    id: "floor-hazard-colour-edit",
    target: "AC32:FloorHazardPatch",
    originalCall: { module: "models/architecture/structure/AutoMovieArchetypeFloorHazardPatch.ts", exportName: "AutoMovieArchetypeFloorHazardPatch", method: "create" },
    currentCall: { module: "templates/architecture/AutoMovieArchetypeFloorHazardPatch.ts", exportName: "AutoMovieArchetypeFloorHazardPatch", method: "part" },
    valid: true,
    faulty: true,
    criteria: ["solids", "bounds", "masses", "finish", "findings"],
  },
  {
    id: "comb-detail-invariance",
    target: "AC36:Comb",
    originalCall: { module: "models/props/household/AutoMovieArchetypeComb.ts", exportName: "AutoMovieArchetypeComb", method: "create" },
    currentCall: { module: "templates/props/AutoMovieArchetypeComb.ts", exportName: "AutoMovieArchetypeComb", method: "part" },
    valid: true,
    faulty: true,
    criteria: ["solids", "bounds", "masses", "detail", "findings"],
  },
  {
    id: "wheel-hub-detail-invariance",
    target: "AC31:WheelHub",
    originalCall: { module: "models/vehicles/land/AutoMovieArchetypeWheelHub.ts", exportName: "AutoMovieArchetypeWheelHub", method: "create" },
    currentCall: { module: "templates/vehicles/AutoMovieArchetypeWheelHub.ts", exportName: "AutoMovieArchetypeWheelHub", method: "part" },
    valid: true,
    faulty: true,
    criteria: ["solids", "bounds", "masses", "detail", "findings"],
  },
  {
    id: "frame-slot-replacement",
    target: "AC12:Frame.part",
    originalCall: null,
    currentCall: { module: "templates/mechanisms/AutoMovieArchetypeFrame.ts", exportName: "AutoMovieArchetypeFrame", method: "part" },
    valid: true,
    faulty: true,
    criteria: ["slot", "solids", "bounds", "ports", "masses", "findings"],
  },
  {
    id: "course-scaling",
    target: null,
    originalCall: null,
    currentCall: { module: "templates/mechanisms/AutoMovieArchetypeCourse.ts", exportName: "AutoMovieArchetypeCourse", method: "part" },
    valid: true,
    faulty: false,
    criteria: ["scaling", "bounds", "masses"],
  },
];
