/** Public operations introduced after the migration inventory, with one consumer each. */
const calls = [
  ["primitives/physics", "ContactSurface", "of", "Contact.of", "contact/declareContactGrip"],
  ["primitives/garment", "GarmentChart", "panel", "GarmentPiece.panel", "garment-piece/declareStrip"],
  ["primitives/garment", "GarmentBand", "strip", "GarmentPiece.strip", "garment-piece/declareStrap"],
  ["primitives/garment", "GarmentDart", "dart", "GarmentPiece.dart", "garment-piece/declareTrapezoid"],
  ["primitives/garment", "GarmentStrap", "strap", "GarmentPiece.strap", "garment-piece/declareSling"],
  ["primitives/garment", "SeamJoin", "join", "GarmentSeam.join", "garment-seam/sewPart"],
  ["primitives/garment", "GarmentFastening", "hardware", "GarmentClosure.hardware", "garment-closure/declareZipper"],
  ["primitives/garment", "GarmentFastening", "lacing", "GarmentClosure.lacing", "garment-closure/declareZipper"],
  ["templates/architecture", "PanelLeaf", "part", "Panel.leaf", "panel-motion/declarePanelPivot"],
  ["templates/garments", "UnderwearBlock", "block", "Underwear.block", "garment-drafts/declareUnderwear"],
  ["templates/garments", "TrousersBlock", "block", "Trousers.block", "garment-drafts/declareTrousersDraft"],
  ["templates/garments", "SkirtBlock", "block", "Skirt.block", "garment-drafts/declareSkirtDraft"],
  ["templates/sport/equipment", "JumpCrossbar", "part", "HighJump.crossbarPart", "high-jump/declareHighJumpPart"],
  ["templates/vehicles", "RunningWheel", "tyre", "WheelModule.tyre", "wheel-assembly/declareWheelModulePart"],
  ["templates/vehicles", "RunningWheel", "hub", "WheelModule.hub", "wheel-assembly/declareWheelModulePart"],
  ["templates/vehicles", "RunningWheel", "spokedRing", "WheelModule.spokedRing", "wheel-carriers/declareHelmPart"],
  ["templates/vehicles", "WheelAssembly", "compose", "WheelModule.compose", "wheel-carriers/runnerAxle"],
  ["templates/props", "PotLid", "part", "CookingPot.lid", "cooking-vessel/declareCookingPotPart"],
  ["templates/props", "TabletopCard", "part", "TabletopSocialProps.part", "card-deck/declareDeckOfCardsPart"],
] as const;

export const commonArchetypeCalls = calls.map(([folder, name, method, original, caller]) => {
  const layer = folder.split("/")[0]!;
  const exportName = "AutoMovieArchetype" + name;
  const module = folder + "/" + exportName + ".ts";
  const [previous, operation] = original.split(".");
  const sibling = "AutoMovieArchetype" + previous;
  return {
    layer, module, exportName, method,
    owner: module + "#" + exportName + "." + method,
    original: folder + "/" + sibling + ".ts#" + sibling + "." + operation,
    caller: "internal/" + layer + "/" + caller + ".ts",
  };
});
