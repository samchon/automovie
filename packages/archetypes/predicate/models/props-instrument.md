# src/models/props/instrument/AutoMovieArchetypeCamera.ts#AutoMovieArchetypeCamera.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeCamera.create` only returns `createCameraArchetype(params, seed)`; the producer path declares the camera family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeCamera.create` reaches only `createCameraArchetype` and its declaration/data helpers plus genuine model-compiler services; no renamed or moved calculation appears on that path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCamera.create` builds a compact camera whose screen is on the back of its body. `deviceCases.ts` cases "device-camera-grIII-screen" and "device-camera-x100vi-screen" check, for both models, that the screen lies on the body's back face, that its normal points out along the model's minus z, and that its top is the model's up. `AutoMovieArchetypeCamera.test.ts` checks that Ricoh's GR III and Fujifilm's X100VI are built whole at their makers' width, height, lens-free thickness and weight with and without a seed, the lens standing before the body, that no seed builds the first model, and that the power grip takes the whole grip bar beside the body at -X with the shutter atop it while the support braces the body's +X edge from below across its height.

# src/models/props/instrument/AutoMovieArchetypeDesktopKeyboard.ts#AutoMovieArchetypeDesktopKeyboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeDesktopKeyboard.create` forwards directly to `createDesktopKeyboardArchetype(params, seed)`; that producer declares the desktop-keyboard family's dimensions, parts, repeats, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDesktopKeyboard.create` has no body work beyond `createDesktopKeyboardArchetype(params, seed)`; every helper on its producer route is declaration data or a genuine model-compiler service, never a hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDesktopKeyboard.create` builds a desktop keyboard whose keys lie on a staggered key-pitch grid. `keyboardCases.ts` case "keyboard-desktop-keys" checks that each key is a pitch square, that a row's neighbours lie one pitch apart, and that the Tab, Shift and digit rows are staggered by a quarter, a half and three quarters of a pitch. It also checks the 1.5-key backslash and the space bar two pitches toward the typist. `AutoMovieArchetypeDesktopKeyboard.test.ts` checks that both Magic Keyboards are built whole at Apple's 41.87 by 1.09 by 11.49 cm and 0.39 or 0.369 kg with and without a seed, and that the key field lies on the top, centred across, five 19.05 mm rows deep behind the same margin at the front and the sides, with the ten-key, one-key-deep home row centred in its third row.

# src/models/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDevice.create` delegates to `createDeviceArchetype(params, seed)`, whose dispatch selects the handheld-device family declaration and lets the model compiler compute geometry, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeDevice.create`, the path through `createDeviceArchetype(params, seed)` contains kind dispatch, device declaration helpers and genuine model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDevice.create` selects a phone, camera, remote, tablet or walkie-talkie by `kind`. `AutoMovieArchetypeDevice.test.ts` checks that every kind, at seeds 1 and 7, builds the same measured body as its own family, and that every kind's banded dimension at twice its maximum is refused with a finding naming it. `deviceCases.ts` case "device-dispatch-phone-screen" checks that the selected phone's screen lies on the body's front face and reads upright.

# src/models/props/instrument/AutoMovieArchetypeKeyboard.ts#AutoMovieArchetypeKeyboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeKeyboard.create` evaluates `createKeyboardArchetype(params, seed)`; its producer supplies the keyboard-family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeKeyboard.create`, the `createKeyboardArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeKeyboard.create` selects a desktop keyboard or a laptop by `kind`. `AutoMovieArchetypeKeyboard.test.ts` checks that the keyboard kind builds the same body as its own family from seeds 1 and 7. It checks that the laptop kind keeps the laptop's open body, properties and contacts but stands open without the `hinge` that closes it, and that a width of twice any model's fixed figure is refused with a finding naming it. `keyboardCases.ts` case "keyboard-dispatch-desktop" checks the selected keyboard's key grid.

# src/models/props/instrument/AutoMovieArchetypeLaptop.ts#AutoMovieArchetypeLaptop.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeLaptop.create` only returns `createLaptopArchetype(params, seed)`; the producer path declares the laptop family's dimensions, parts, repeats, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeLaptop.create` reaches only `createLaptopArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLaptop.create` builds a laptop whose lid closes over its deck on a `hinge`. `deviceCases.ts` cases "device-laptop-air13-screen" and "device-laptop-air15-screen" check that the open screen is centred on the tilted lid and half the lid's thickness off its middle toward the typist. Case "device-laptop-air13-closed" checks that at 110 degrees the screen lies on the deck's top over its middle and the lid's grasp at the deck's front edge. Case "device-laptop-air13-past-travel" checks that 111 degrees is refused, and `keyboardCases.ts` case "keyboard-laptop-keys" checks the deck's key grid. `AutoMovieArchetypeLaptop.test.ts` checks that each Air's deck has Apple's footprint and weight with and without a seed, that the open screen leans back by the hinge's whole travel and faces the typist with its centre on the lid's face plane half a deck depth up from the hinge, as tall as the deck is deep and as wide, and that the hinge runs along X on the deck's rear top edge and closing it moves the screen down without moving the keys, the home row or any key.

# src/models/props/instrument/AutoMovieArchetypePhone.ts#AutoMovieArchetypePhone.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypePhone.create` forwards directly to `createPhoneArchetype(params, seed)`; that producer declares the phone family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypePhone.create` has no body work beyond `createPhoneArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePhone.create` builds a phone whose screen is on the front of its body. `deviceCases.ts` case "device-phone-screen" checks that the screen lies on the body's front face, that its normal points out along the model's plus z, and that its top is the model's up. `AutoMovieArchetypePhone.test.ts` sweeps 200 seeds and checks that the measured width, height, thickness and weight cover Apple's stated phone `BANDS`, and that no seed builds each at its band's middle. It checks that the glass is centred on the front inside its edges and the lens sits high on the back looking out of it, and that the power grip takes the thickness on the back up the lower case from the bottom while the lateral pinch spans the width across the thickness below the grip's middle.

# src/models/props/instrument/AutoMovieArchetypeRadio.ts#AutoMovieArchetypeRadio.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeRadio.create` delegates to `createRadioArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeRadio.create`, the path through `createRadioArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeRadio.create` builds a handheld radio whose depth follows its battery model. `handheldCases.ts` case "handheld-radio" checks that the default NiMH radio rests at height zero and is 42 mm deep. Case "handheld-radio-light-battery" checks that the 1600 mAh lithium-ion model is 39 mm deep. `AutoMovieArchetypeRadio.test.ts` checks that the CP200d on each of its four batteries is built at Motorola's width, height, depth and weight with and without a seed, and that the speaker covers the whole front sounding out of it while the power grip takes the whole back across the thickness and the height.

# src/models/props/instrument/AutoMovieArchetypeRemote.ts#AutoMovieArchetypeRemote.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeRemote.create` evaluates `createRemoteArchetype(params, seed)`; its producer supplies the remote family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeRemote.create`, the `createRemoteArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeRemote.create` builds a remote control with a button for the thumb. `handheldCases.ts` case "handheld-remote" checks that the default remote rests at height zero, is 13.9 cm high, the middle of its stated height band, and has its button on the upper half. `AutoMovieArchetypeRemote.test.ts` sweeps 200 seeds and checks that the measured width, height, thickness and weight cover the stated remote `BANDS`, that an author's width inside the band is kept while one beyond it is refused naming it, and that the button lies on the front face pressed into it above the power grip, which takes the thickness on the back, while the pinch spans the width across the thickness.

# src/models/props/instrument/AutoMovieArchetypeTablet.ts#AutoMovieArchetypeTablet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeTablet.create` only returns `createTabletArchetype(params, seed)`; the producer path declares the tablet family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeTablet.create` reaches only `createTabletArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTablet.create` builds a Wi-Fi or cellular tablet whose screen fills its front. `deviceCases.ts` cases "device-tablet-wifi-screen" and "device-tablet-cellular-screen" check, for both models, that the screen lies on the body's front face, that its normal points out along the model's plus z, and that its top is the model's up. `AutoMovieArchetypeTablet.test.ts` checks that both iPads are built at Apple's size and weight standing on Y zero with and without a seed, and that the screen covers the whole front while the power grip takes the whole back at the case's middle across the thickness and the height.

# src/models/props/instrument/AutoMovieArchetypeWatch.ts#AutoMovieArchetypeWatch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeWatch.create` forwards directly to `createWatchArchetype(params, seed)`; that producer declares the watch family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeWatch.create` has no body work beyond `createWatchArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeWatch.create` builds a wristwatch whose case sits on its strap. `personalCases.ts` case "personal-watch" checks that the watch rests at height zero, that the strap spans its `depth` dimension, that the case spans its `width` and `height` dimensions, and that the case's underside meets the strap's top.

# src/models/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.phone

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDevice.IProducers.phone` is a type-only callable signature for the phone producer; the runtime `PRODUCERS` binding returns `AutoMovieArchetypePhone.create`, which delegates the phone declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDevice.IProducers.phone` signature contains no function body, and its runtime binding points directly at `AutoMovieArchetypePhone.create`; no calculation is hidden in this interface member.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDevice.IProducers.phone` names `AutoMovieArchetypePhone.create` as the phone's producer. `AutoMovieArchetypeDevice.test.ts` checks that `AutoMovieArchetypeDevice.create({ kind: "phone" })` builds the same body as that producer from seeds 1 and 7. `deviceCases.ts` cases "device-dispatch-phone-screen" and "device-phone-screen" check the same upright front screen through the selector and the producer.

# src/models/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.camera

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDevice.IProducers.camera` types the camera producer callback, and the runtime `PRODUCERS` entry returns `AutoMovieArchetypeCamera.create`, which supplies the camera declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDevice.IProducers.camera` member has no implementation body; its `PRODUCERS` getter only returns `AutoMovieArchetypeCamera.create`, so no calculation path exists in the signature.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDevice.IProducers.camera` names `AutoMovieArchetypeCamera.create` as the camera's producer. `AutoMovieArchetypeDevice.test.ts` checks that `AutoMovieArchetypeDevice.create({ kind: "camera" })` builds the same body as that producer from seeds 1 and 7. `deviceCases.ts` case "device-camera-grIII-screen" checks the producer's upright screen on the back face.

# src/models/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.remote

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDevice.IProducers.remote` interface member declares the remote factory signature, while the runtime `PRODUCERS` getter returns `AutoMovieArchetypeRemote.create` and leaves compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDevice.IProducers.remote` member is callable type metadata only; its runtime value comes from `AutoMovieArchetypeRemote.create`, and no body or hidden calculation belongs to this signature.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDevice.IProducers.remote` names `AutoMovieArchetypeRemote.create` as the remote's producer. `AutoMovieArchetypeDevice.test.ts` checks that `AutoMovieArchetypeDevice.create({ kind: "remote" })` builds the same body as that producer from seeds 1 and 7. `handheldCases.ts` case "handheld-remote" checks the producer's button on the case's upper half, its exact station being a construction estimate no source states.

# src/models/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.tablet

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDevice.IProducers.tablet` states the tablet producer type; at runtime `PRODUCERS.tablet` returns `AutoMovieArchetypeTablet.create`, whose family declaration the model compiler resolves.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDevice.IProducers.tablet` declaration adds only an interface signature and resolves to `AutoMovieArchetypeTablet.create`; it contains no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDevice.IProducers.tablet` names `AutoMovieArchetypeTablet.create` as the tablet's producer. `AutoMovieArchetypeDevice.test.ts` checks that `AutoMovieArchetypeDevice.create({ kind: "tablet" })` builds the same body as that producer from seeds 1 and 7. `deviceCases.ts` case "device-tablet-wifi-screen" checks the producer's upright front screen.

# src/models/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.walkieTalkie

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDevice.IProducers.walkieTalkie` is the type of the walkie-talkie callback and its runtime `PRODUCERS` binding is `AutoMovieArchetypeRadio.create`, which delegates the radio declaration and model to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDevice.IProducers.walkieTalkie` member has no body, and its runtime getter returns `AutoMovieArchetypeRadio.create` directly; no calculation or helper body is hidden in its declaration.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDevice.IProducers.walkieTalkie` names `AutoMovieArchetypeRadio.create` as the walkie-talkie's producer. `AutoMovieArchetypeDevice.test.ts` checks that `AutoMovieArchetypeDevice.create({ kind: "walkieTalkie" })` builds the same body as that producer from seeds 1 and 7. `handheldCases.ts` case "handheld-radio" checks the producer's default radio 42 mm deep.

# src/models/props/instrument/AutoMovieArchetypeKeyboard.ts#AutoMovieArchetypeKeyboard.IProducers.keyboard

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeKeyboard.IProducers.keyboard` types the desktop-keyboard producer, and the runtime `PRODUCERS.keyboard` getter returns `AutoMovieArchetypeDesktopKeyboard.create` for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeKeyboard.IProducers.keyboard` member is an interface signature with no body; its runtime binding `AutoMovieArchetypeDesktopKeyboard.create` supplies the computation path, not this member.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeKeyboard.IProducers.keyboard` names `AutoMovieArchetypeDesktopKeyboard.create` as the desktop keyboard's producer. `AutoMovieArchetypeKeyboard.test.ts` checks that `AutoMovieArchetypeKeyboard.create({ kind: "keyboard" })` builds the same body as that producer from seeds 1 and 7. `keyboardCases.ts` cases "keyboard-dispatch-desktop" and "keyboard-desktop-keys" check the same key grid through the selector and the producer.

# src/models/props/instrument/AutoMovieArchetypeKeyboard.ts#AutoMovieArchetypeKeyboard.IProducers.laptop

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeKeyboard.IProducers.laptop` declares the laptop producer callback type, while `PRODUCERS.laptop` returns `AutoMovieArchetypeLaptop.create`, whose declaration the model compiler compiles.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeKeyboard.IProducers.laptop` declaration has no implementation body and its runtime getter simply returns `AutoMovieArchetypeLaptop.create`; it hides no calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeKeyboard.IProducers.laptop` names `AutoMovieArchetypeLaptop.create` as the laptop's producer. `AutoMovieArchetypeKeyboard.test.ts` checks that the selector's `laptop` kind, at seeds 1 and 7, keeps that producer's body and properties. It also checks that the producer's lid rides a `hinge` that closes it, which the selector's laptop leaves out to stand open. `keyboardCases.ts` case "keyboard-laptop-keys" checks the producer's key grid.