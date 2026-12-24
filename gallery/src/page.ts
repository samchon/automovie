/**
 * What a browser page needs to list scenes and show a baked take. Its modules
 * load no motion, body, archetype or compiler code, so a page can import them
 * before the reader asks for a take.
 */
export * from "./baked/BakedTake";
export * from "./scenes/SceneTrack";
export * from "./scenes/SceneTake";
export * from "./scenes/layParts";
export * from "./scenes/structures/IScene";
export * from "./scenes/structures/IScenePart";
export * from "./takes/structures/IStagedTake";
export * from "./takes/structures/ITakeVerdict";
