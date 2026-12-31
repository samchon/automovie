import type { IEnvironmentState } from "./IEnvironmentState";

/** Publish the same ordered layout for a complete build and for an edited product. */
export function publishEnvironmentLayout(
  state: IEnvironmentState,
  digest: (value: unknown) => string,
  worldKey: string = digest(state.collisions),
): IEnvironmentState {
  const { id, scope, placements, spaces } = state.layout;
  return {
    ...state,
    worldKey,
    layout: {
      ...state.layout,
      key: digest({
        id,
        scope,
        placements: placements.map(({ model, ...rest }) => ({
          ...rest,
          model: model?.key,
        })),
        spaces,
        anchors: state.anchors,
        collisions: worldKey,
        lights: state.lights,
        sets: state.sets,
        portals: state.portals,
        links: state.links,
        fixtures: state.fixtures,
        tracks: state.tracks,
        instances: state.instances.map(({ prototypes, ...set }) => ({
          ...set,
          prototypes: prototypes.map(({ id, model }) => ({
            id,
            key: model.key,
          })),
        })),
        props: state.props,
        mounts: state.mounts,
        layers: state.layers,
        mechanism: state.mechanism,
      }),
    },
  };
}
