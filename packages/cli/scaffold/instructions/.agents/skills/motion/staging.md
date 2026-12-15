# Staging

## Reading the scene

Read the scene's opening state, action and dialogue. Follow props, supports, entrances, exits, silence and off-screen action through the beats.

Develop blocking, gestures, timing, framing, editing and sound within the screenplay's causes, outcomes, intended reveals and fixed requirements. Choose details that convey the action and atmosphere. [Trace the choices](../development/modules.md#documenting-source) to the beats they serve.

## Blocking

<!-- @reference [DGA](https://www.dga.org/the-guild/councils/west/western-adupm-council/committees-of-the-adupm-west/standing-ad-upm-committees/first-ad-committee/setting-background) on cueing background performers. [Disney Animation](https://cdn.disneyanimation.com/uploads/publications/SIGGRAPH_2025_The_Art_of_Crowds_Animation.pdf) on attention in crowds. [DirectorSKILL](https://github.com/wuwangzhang1216/DirectorSKILL/blob/c65ae0d14457053efb1e354c7e7f7e120d97fad1/references/blocking-and-staging.md#proxemics-distance-is-dialogue) compares who approaches during the same exchange. -->

Stage movement between named zones and landmarks. Resolve coordinates in the set entity.

Read a supplied storyboard, sketch or reference image into numbers before authoring motion. Place each actor and camera on a metric grid over the set's plan, and time each beat in seconds. Take the image's labeled dimensions over its pixels, because a generated image need not be drawn to scale. Lay it as the inspection `underlay`, pinned at two points of known floor position such as a scale bar's ends. Draw the floor `grid`, and read positions from the capture.

Route a walk through a built set with `AutoMovieCoreBuiltRoute.plan` from `@automovie/core`. Pass each walker's radius and height, the shot second it walks at and any staged obstacles. Then pass its waypoints to the path walk or the crowd goal, and choose the gait from each leg. Fix a refusal at the set record or the blocking it names, never by hand-placing points around it.

## Acting

Choose [movement](compose/composition.md#choosing-movement) for each performer, including off-screen behavior. In silent hints, make the causes and reactions in spoken beats visible through gesture and facial acting. Preserve pauses and anticipation.

Enter active beats in motion, a ready stance or a purposeful idle. Reserve a bare stand or isolated look for intended attention or stillness. Inspect every visible performer. Carry background groups through each beat with spacing, focus, reaction and resolution.

When the screenplay leaves an approach open, compare who closes the distance and who holds position. Choose the blocking that makes the intended initiative readable.

For stylized movement beyond everyday biomechanics, use framing, timing, expressive poses and custom commands where installed actions fall short. Check silhouette and rhythm in the delivery view.

Give each entity one transform owner. Fix reach and scale at their owners while preserving the authored outcome.

[Frame and light](cameras-and-lights.md) the action. Recheck the scene after changes to blocking, camera or continuity.
