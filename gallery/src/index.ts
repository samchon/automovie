/**
 * Scene catalog, archetypes, baked take codec, scene records and shared types.
 * It runs in a browser, but its scenes and archetypes load `@automovie/motions`,
 * `@automovie/archetypes` and the compiler. A page that shows a baked take
 * imports `@automovie/gallery/page` instead and loads this on demand. Motion
 * planning lives under `@automovie/gallery/compute`, and checks that need
 * `node:*` under `@automovie/gallery/checks`.
 */
export * from "./archetypes/ArchetypeRegistry";
export * from "./baked/BakedTake";
export * from "./playground/PlaygroundAddress";
export * from "./playground/package/describePlaygroundFinding";
export * from "./playground/package/playgroundRefusal";
export * from "./playground/structures/IPlaygroundComposition";
export * from "./playground/structures/IPlaygroundRefusal";
export * from "./playground/structures/IPlaygroundTimeline";
export * from "./playground/structures/IPlaygroundVerdicts";
export * from "./scenes/SCENE_FPS";
export * from "./scenes/SCENES";
export * from "./scenes/requireScene";
export * from "./scenes/SceneTake";
export * from "./scenes/SceneTrack";
export * from "./scenes/data/GALLERY_MOTION_EXAMPLES";
export { workoutBurpee } from "./scenes/data/workoutBurpee";
export * from "./scenes/data/SceneBuild";
export * from "./scenes/formatSceneChain";
export * from "./scenes/package/SceneArchetype";
export * from "./scenes/package/scenePracticalLight";
export * from "./scenes/sceneTrajectoryBuilder";
export * from "./scenes/layParts";
export * from "./scenes/structures/IScene";
export * from "./scenes/structures/IScenePart";
export * from "./takes/structures/IStagedTake";
export * from "./takes/structures/ITakeVerdict";
export * from "./scenes/structures/ISceneChainNames";
export * from "./scenes/unstagedMotions";
export * from "./takes/FILM_FPS";
export * from "./takes/TakeFace";
export * from "./takes/structures/ITake";
export * from "./takes/structures/ITakeRequest";
export * from "./takes/structures/ITakeResponse";
