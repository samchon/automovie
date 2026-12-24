# Materials

- Keep shade and highlights out of the color.
- For visible grain, weave or brushing, seed a `procedural` surface. Build its `pattern` with `AutoMovieGeometryProceduralPattern` from `@automovie/geometry`, with the `axis` along the grain, warp or brush direction, or from the same nodes.
- For a thin clear pane, set `transmission` with zero `thickness`.
- Use textures without painted joints where modeled tiles or boards already have gaps.
