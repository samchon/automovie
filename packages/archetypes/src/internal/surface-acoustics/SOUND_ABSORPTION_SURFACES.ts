import type { IAutoMovieSoundAbsorption } from "@automovie/interface";

/**
 * Centres of the octave bands, hertz. A row without a seventh figure was not
 * measured at 8 kHz.
 */
const CENTRES = [125, 250, 500, 1000, 2000, 4000, 8000] as const;

/** One row of the table. */
const absorbs = (...shares: readonly number[]): IAutoMovieSoundAbsorption => ({
  bands: shares.map((absorption, band) => ({ hz: CENTRES[band]!, absorption })),
});

/**
 * Measured absorption of built surfaces, seats and people. Seats and people are
 * given for the area of floor they cover.
 *
 * The rows are those of the annex of Michael Vorlaender, Auralization, Springer,
 * 2008, as pyroomacoustics publishes them. The book itself was not opened.
 *
 * @reference LCAV/pyroomacoustics `021a666077` (MIT, Copyright (c) 2014-2017
 * EPFL-LCAV, Copyright (c) 2018-2026 Robin Scheibler and pyroomacoustics
 * contributors), `pyroomacoustics/data/materials.json`, `absorption`; its
 * source, `pyroomacoustics/parameters.py`, lines 249-257
 */
export const SOUND_ABSORPTION_SURFACES = {
  /** Walls, hard surfaces average (brick walls, plaster, hard floors, etc.). */
  hardAverage: absorbs(0.02, 0.02, 0.03, 0.03, 0.04, 0.05, 0.05),
  /** Walls, rendered brickwork. */
  brickworkRendered: absorbs(0.01, 0.02, 0.02, 0.03, 0.03, 0.04, 0.04),
  /** Rough concrete. */
  roughConcrete: absorbs(0.02, 0.03, 0.03, 0.03, 0.04, 0.07, 0.07),
  /** Smooth unpainted concrete. */
  unpaintedConcrete: absorbs(0.01, 0.01, 0.02, 0.02, 0.02, 0.05, 0.05),
  /** Rough lime wash. */
  roughLimeWash: absorbs(0.02, 0.03, 0.04, 0.05, 0.04, 0.03, 0.02),
  /** Smooth brickwork with flush pointing, painted. */
  brickworkPainted: absorbs(0.01, 0.01, 0.02, 0.02, 0.02, 0.02, 0.02),
  /** Smooth brickwork, 10 mm deep pointing, pit sand mortar. */
  brickworkDeepPointing: absorbs(0.08, 0.09, 0.12, 0.16, 0.22, 0.24, 0.24),
  /** Brick wall, stuccoed with a rough finish. */
  brickworkStuccoed: absorbs(0.03, 0.03, 0.03, 0.04, 0.05, 0.07, 0.07),
  /** Ceramic tiles with a smooth surface. */
  ceramicTiles: absorbs(0.01, 0.01, 0.01, 0.02, 0.02, 0.02, 0.02),
  /** Limestone walls. */
  limestoneWall: absorbs(0.02, 0.02, 0.03, 0.04, 0.05, 0.05, 0.05),
  /** Reverberation chamber walls. */
  reverbChamber: absorbs(0.01, 0.01, 0.01, 0.02, 0.02, 0.04, 0.04),
  /** Concrete floor. */
  concreteFloor: absorbs(0.01, 0.03, 0.05, 0.02, 0.02, 0.02, 0.02),
  /** Marble floor. */
  marbleFloor: absorbs(0.01, 0.01, 0.01, 0.02, 0.02, 0.02, 0.02),
  /**
   * 2 * 13 mm plasterboard on steel frame, 50 mm mineral wool in cavity,
   * surface painted.
   */
  plasterboard: absorbs(0.15, 0.1, 0.06, 0.04, 0.04, 0.05, 0.05),
  /** Wooden lining, 12 mm fixed on frame. */
  woodenLining: absorbs(0.27, 0.23, 0.22, 0.15, 0.1, 0.07, 0.06),
  /** Single pane of glass, 3 mm. */
  glassPane: absorbs(0.08, 0.04, 0.03, 0.03, 0.02, 0.02, 0.02),
  /** Glass window, 0.68 kg/m2. */
  glassWindow: absorbs(0.1, 0.05, 0.04, 0.03, 0.03, 0.03, 0.03),
  /** Lead glazing. */
  leadGlazing: absorbs(0.3, 0.2, 0.14, 0.1, 0.05, 0.05),
  /** Double glazing, 2 to 3 mm glass, > 30 mm gap. */
  doubleGlazingWideGap: absorbs(0.15, 0.05, 0.03, 0.03, 0.02, 0.02, 0.02),
  /** Double glazing, 2 to 3 mm glass, 10 mm gap. */
  doubleGlazingNarrowGap: absorbs(0.1, 0.07, 0.05, 0.03, 0.02, 0.02, 0.02),
  /** Double glazing, lead on the inside. */
  doubleGlazingLeadInside: absorbs(0.15, 0.3, 0.18, 0.1, 0.05, 0.05),
  /** Thin plywood panelling. */
  plywoodThin: absorbs(0.42, 0.21, 0.1, 0.08, 0.06, 0.06),
  /** 16 mm wood on 40 mm studs. */
  woodOnStuds: absorbs(0.18, 0.12, 0.1, 0.09, 0.08, 0.07, 0.07),
  /** Audience floor, 2 layers, 33 mm on sleepers over concrete. */
  audienceFloor: absorbs(0.09, 0.06, 0.05, 0.05, 0.05, 0.04),
  /** Wood, stage floor, 2 layers, 27 mm over airspace. */
  stageFloor: absorbs(0.1, 0.07, 0.06, 0.06, 0.06, 0.06),
  /** Solid wooden door. */
  woodenDoor: absorbs(0.14, 0.1, 0.06, 0.08, 0.1, 0.1, 0.1),
  /** Linoleum, asphalt, rubber, or cork tile on concrete. */
  linoleumOnConcrete: absorbs(0.02, 0.03, 0.03, 0.03, 0.03, 0.02),
  /** Cotton carpet. */
  carpetCotton: absorbs(0.07, 0.31, 0.49, 0.81, 0.66, 0.54, 0.48),
  /**
   * Loop pile tufted carpet, 1.4 kg/m2, 9.5 mm pile height: On hair pad, 3.0
   * kg/m2.
   */
  carpetLoopPileOnHairPad: absorbs(0.1, 0.4, 0.62, 0.7, 0.63, 0.88),
  /** Thin carpet, cemented to concrete. */
  carpetThin: absorbs(0.02, 0.04, 0.08, 0.2, 0.35, 0.4),
  /** 6 mm pile carpet bonded to closed-cell foam underlay. */
  carpetOnClosedCellFoam: absorbs(0.03, 0.09, 0.25, 0.31, 0.33, 0.44, 0.44),
  /** 6 mm pile carpet bonded to open-cell foam underlay. */
  carpetOnOpenCellFoam: absorbs(0.03, 0.09, 0.2, 0.54, 0.7, 0.72, 0.72),
  /** 9 mm tufted pile carpet on felt underlay. */
  carpetTuftedOnFelt: absorbs(0.08, 0.08, 0.3, 0.6, 0.75, 0.8, 0.8),
  /** Needle felt 5 mm stuck to concrete. */
  needleFelt: absorbs(0.02, 0.02, 0.05, 0.15, 0.3, 0.4, 0.4),
  /** 10 mm soft carpet on concrete. */
  carpetSoft: absorbs(0.09, 0.08, 0.21, 0.26, 0.27, 0.37),
  /** Hairy carpet on 3 mm felt. */
  carpetHairy: absorbs(0.11, 0.14, 0.37, 0.43, 0.27, 0.25, 0.25),
  /** 5 mm rubber carpet on concrete. */
  carpetRubber: absorbs(0.04, 0.04, 0.08, 0.12, 0.1, 0.1),
  /** Carpet 1.35 kg/m2, on hair felt or foam rubber. */
  carpetOnHairFelt: absorbs(0.08, 0.24, 0.57, 0.69, 0.71, 0.73),
  /**
   * Cocos fibre roll felt, 29 mm thick (unstressed), reverse side clad with
   * paper, 2.2 kg/m2, 2 Rayl.
   */
  cocosFibreRoll: absorbs(0.1, 0.13, 0.22, 0.35, 0.47, 0.57),
  /** Cotton curtains (0.5 kg/m2) draped to 3/4 area approx. 130 mm from wall. */
  curtainsCottonHeavy: absorbs(0.3, 0.45, 0.65, 0.56, 0.59, 0.71, 0.71),
  /** Curtains (0.2 kg/m2) hung 90 mm from wall. */
  curtainsLight: absorbs(0.05, 0.06, 0.39, 0.63, 0.7, 0.73, 0.73),
  /** Cotton cloth (0.33 kg/m2) folded to 7/8 area. */
  clothCottonFolded: absorbs(0.03, 0.12, 0.15, 0.27, 0.37, 0.42),
  /** Densely woven window curtains 90 mm from wall. */
  curtainsDenselyWoven: absorbs(0.06, 0.1, 0.38, 0.63, 0.7, 0.73),
  /** Vertical blinds, 15 cm from wall, half opened (45 degrees). */
  blindsHalfOpen: absorbs(0.03, 0.09, 0.24, 0.46, 0.79, 0.76),
  /** Vertical blinds, 15 cm from wall, open (90 degrees). */
  blindsOpen: absorbs(0.03, 0.06, 0.13, 0.28, 0.49, 0.56),
  /** Tight velvet curtains. */
  curtainsVelvet: absorbs(0.05, 0.12, 0.35, 0.45, 0.38, 0.36, 0.36),
  /** Curtain fabric, 15 cm from wall. */
  curtainsFabric: absorbs(0.1, 0.38, 0.63, 0.52, 0.55, 0.65),
  /** Curtain fabric, folded, 15 cm from wall. */
  curtainsFabricFolded: absorbs(0.12, 0.6, 0.98, 1, 1, 1, 1),
  /** Curtains of close-woven glass mat hung 50 mm from wall. */
  curtainsGlassMat: absorbs(0.03, 0.03, 0.15, 0.4, 0.5, 0.5, 0.5),
  /** Studio curtains, 22 cm from wall. */
  studioCurtains: absorbs(0.36, 0.26, 0.51, 0.45, 0.62, 0.76),
  /** Wooden chairs without cushion. */
  chairsWooden: absorbs(0.05, 0.08, 0.1, 0.12, 0.12, 0.12),
  /** Unoccupied plastic chairs. */
  chairsUnoccupiedPlastic: absorbs(0.06, 0.1, 0.1, 0.2, 0.3, 0.2, 0.2),
  /** Medium upholstered concert chairs, empty. */
  chairsMediumUpholstered: absorbs(0.49, 0.66, 0.8, 0.88, 0.82, 0.7),
  /** Heavily upholstered seats, unoccupied. */
  chairsHeavyUpholstered: absorbs(0.7, 0.76, 0.81, 0.84, 0.84, 0.81),
  /** Empty chairs, upholstered with cloth cover. */
  chairsUpholsteredCloth: absorbs(0.44, 0.6, 0.77, 0.89, 0.82, 0.7, 0.7),
  /** Empty chairs, upholstered with leather cover. */
  chairsUpholsteredLeather: absorbs(0.4, 0.5, 0.58, 0.61, 0.58, 0.5, 0.5),
  /** Unoccupied, moderately upholstered chairs (0.90 m x 0.55 m). */
  chairsUpholsteredModerate: absorbs(0.44, 0.56, 0.67, 0.74, 0.83, 0.87),
  /** Areas with audience, orchestra or choir including narrow aisles. */
  audienceOrchestraChoir: absorbs(0.6, 0.74, 0.88, 0.96, 0.93, 0.85, 0.85),
  /** Audience on wooden chairs, 1 per m2. */
  audienceOnWoodenChairsSparse: absorbs(0.16, 0.24, 0.56, 0.69, 0.81, 0.78, 0.78),
  /** Audience on wooden chairs, 2 per m2. */
  audienceOnWoodenChairs: absorbs(0.24, 0.4, 0.78, 0.98, 0.96, 0.87, 0.87),
  /** Orchestra with instruments on podium, 1.5 m2 per person. */
  orchestra: absorbs(0.27, 0.53, 0.67, 0.93, 0.87, 0.8, 0.8),
  /** Audience area, 0.72 persons / m2. */
  audienceSparse: absorbs(0.1, 0.21, 0.41, 0.65, 0.75, 0.71),
  /** Audience area, 1 person / m2. */
  audienceOnePerSquareMetre: absorbs(0.16, 0.29, 0.55, 0.8, 0.92, 0.9),
  /** Audience area, 1.5 persons / m2. */
  audienceThreePerTwoSquareMetres: absorbs(0.22, 0.38, 0.71, 0.95, 0.99, 0.99),
  /** Audience area, 2 persons / m2. */
  audienceTwoPerSquareMetre: absorbs(0.26, 0.46, 0.87, 0.99, 0.99, 0.99),
  /** Audience in moderately upholstered chairs 0.85 m x 0.63 m. */
  audienceOnUpholsteredChairs: absorbs(0.72, 0.82, 0.91, 0.93, 0.94, 0.87),
  /** Audience in moderately upholstered chairs 0.90 m x 0.55 m. */
  audienceOnUpholsteredChairsClose: absorbs(0.55, 0.86, 0.83, 0.87, 0.9, 0.87),
  /** Fabric-covered panel, 6 pcf rockwool core. */
  panelFabricCovered: absorbs(0.46, 0.93, 1, 1, 1, 1, 1),
  /** Fabric-covered panel, 8 pcf rockwool core. */
  panelFabricCoveredDense: absorbs(0.21, 0.66, 1, 1, 0.97, 0.98, 0.98),
  /**
   * Facing-brick brickwork, open butt joins, brick dimensions 230 x 50 x 55
   * mm.
   */
  facingBrick: absorbs(0.04, 0.14, 0.49, 0.35, 0.31, 0.36),
  /** Acoustical plaster, approx. 25 mm thick, 3.5 kg/m2/cm. */
  acousticalPlaster: absorbs(0.17, 0.36, 0.66, 0.65, 0.62, 0.68),
  /** Rockwool thickness = 50 mm, 80 kg/m3. */
  rockwoolDense: absorbs(0.22, 0.6, 0.92, 0.9, 0.88, 0.88, 0.88),
  /** Rockwool thickness = 50 mm, 40 kg/m3. */
  rockwool: absorbs(0.23, 0.59, 0.86, 0.86, 0.86, 0.86, 0.86),
  /** 50 mm mineral wool (40 kg/m3), glued to wall, untreated surface. */
  mineralWoolOnWall: absorbs(0.15, 0.7, 0.6, 0.6, 0.85, 0.9, 0.9),
  /** 50 mm mineral wool (70 kg/m3) 300 mm in front of wall. */
  mineralWoolBeforeWall: absorbs(0.7, 0.45, 0.65, 0.6, 0.75, 0.65, 0.65),
  /**
   * Gypsum board, perforation 19.6%, hole diameter 15 mm, backed by fibrous
   * web 12 Rayl, 100 mm cavity filled with mineral fibre mat 1.05 kg/m2, 7.5
   * Rayl.
   */
  gypsumBoardPerforated: absorbs(0.3, 0.69, 1, 0.81, 0.66, 0.62),
  /**
   * Perforated veneered chipboard, 50 mm, 1 mm holes, 3 mm spacing, 9% hole
   * surface ratio, 150 mm cavity filled with 30 mm mineral wool.
   */
  perforatedVeneeredChipboard: absorbs(0.41, 0.67, 0.58, 0.59, 0.68, 0.35),
  /** Fibre absorber, mineral fibre, 20 mm thick, 3.4 kg/m2, 50 mm cavity. */
  mineralFibreOverCavity: absorbs(0.2, 0.56, 0.82, 0.87, 0.7, 0.53),
  /**
   * Fibre absorber, mats of porous flexible fibrous web fabric,
   * self-extinguishing.
   */
  fibrousWebMat: absorbs(0.07, 0.07, 0.2, 0.41, 0.75, 0.97),
  /** Plasterboard ceiling on battens with large air-space above. */
  ceilingPlasterboard: absorbs(0.2, 0.15, 0.1, 0.08, 0.04, 0.02),
  /**
   * Fibre absorber on perforated sheet metal cartridge, 0.5 mm zinc-plated
   * steel, 1.5 mm hole diameter, 200 mm cavity filled with 20 mm mineral wool
   * (20 kg/m3), inflammable.
   */
  ceilingFibreAbsorber: absorbs(0.48, 0.97, 1, 0.97, 1, 1, 1),
  /** Fissured ceiling tile. */
  ceilingFissuredTile: absorbs(0.49, 0.53, 0.53, 0.75, 0.92, 0.99),
  /** Perforated 27 mm gypsum board (16%), d = 4.5 mm, 300 mm from ceiling. */
  ceilingPerforatedGypsumBoard: absorbs(0.45, 0.55, 0.6, 0.9, 0.86, 0.75),
  /** Wedge-shaped, melamine foam, ceiling tile. */
  ceilingMelamineFoam: absorbs(0.12, 0.33, 0.83, 0.97, 0.98, 0.95),
  /**
   * Metal panel ceiling, backed by 20 mm Sillan acoustic tiles, panel width
   * 85 mm, panel spacing 15 mm, cavity 35 cm.
   */
  ceilingMetalPanel: absorbs(0.59, 0.8, 0.82, 0.65, 0.27, 0.23),
  /** Microperforated foil Microsorber. */
  microperforatedFoil: absorbs(0.06, 0.28, 0.7, 0.68, 0.74, 0.53),
  /** Microperforated glass sheets, 5 mm cavity. */
  microperforatedGlassSheets: absorbs(0.1, 0.45, 0.85, 0.3, 0.1, 0.05),
  /** Hanging absorber panels (foam), 400 mm depth, 400 mm distance. */
  hangingFoamPanelsClose: absorbs(0.25, 0.45, 0.8, 0.9, 0.85, 0.8),
  /** Hanging absorber panels (foam), 400 mm depth, 700 mm distance. */
  hangingFoamPanels: absorbs(0.2, 0.3, 0.6, 0.75, 0.7, 0.7),
} as const satisfies Readonly<Record<string, IAutoMovieSoundAbsorption>>;
